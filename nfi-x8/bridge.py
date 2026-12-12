# SPDX-License-Identifier: GPL-3.0-only
"""Read-only input/output adapter for iterativ's NostalgiaForInfinity X8."""

import json
import sys
from types import ModuleType, SimpleNamespace

import numpy as np
import pandas as pd


TIMEFRAME_MINUTES = {"5m": 5, "15m": 15, "1h": 60, "4h": 240, "1d": 1440}
EXTRA_TA_OPTIONS = {
    "BBANDS": ("nbdevup", "nbdevdn", "matype"),
    "STDDEV": ("nbdev",),
    "STOCHF": ("fastk_period", "fastd_period", "fastd_matype"),
    "ULTOSC": ("timeperiod1", "timeperiod2", "timeperiod3"),
    "OBV": (),
}
TA_OPTIONS_DEFAULTS = {
    "timeperiod": 30, "nbdevup": 2.0, "nbdevdn": 2.0, "matype": 0,
    "nbdev": 1.0, "fastk_period": 5, "fastd_period": 3, "fastd_matype": 0,
    "timeperiod1": 7, "timeperiod2": 14, "timeperiod3": 28,
}


def module(name, **attributes):
    result = ModuleType(name)
    vars(result).update(attributes)
    sys.modules[name] = result
    return result


def merge_informative_pair(base, informative, timeframe, informative_frame, *, ffill):
    # An informative candle becomes available at its close, measured against
    # the base candle's close. X8 forward-fills after collecting all columns.
    delay = TIMEFRAME_MINUTES[informative_frame] - TIMEFRAME_MINUTES[timeframe]
    shifted = informative.add_suffix(f"_{informative_frame}")
    shifted["_available"] = informative["date"] + pd.to_timedelta(delay, unit="min")
    if ffill:
        return pd.merge_asof(base, shifted, left_on="date", right_on="_available").drop(columns="_available")
    return base.merge(shifted, left_on="date", right_on="_available", how="left").drop(columns="_available")


def install_talib_bridge():
    from js import calculateTa
    from pyodide.ffi import to_js

    period_defaults = {
        "RSI": 14, "AROON": 14, "MFI": 14, "WILLR": 14, "CCI": 14,
        "ADX": 14, "PLUS_DI": 14, "MINUS_DI": 14, "ROC": 10, "BBANDS": 5,
        "STDDEV": 5,
    }
    outputs = {"BBANDS": 3, "AROON": 2, "STOCHF": 2}
    functions = ["RSI", "AROON", "ROC", "MIN", "MAX", "SMA", "STOCHF", "MFI", "WILLR",
                 "EMA", "BBANDS", "ULTOSC", "CCI", "ADX", "PLUS_DI", "MINUS_DI", "OBV", "SUM", "STDDEV"]

    def build(name):
        def calculate(*args, **params):
            series = [np.asarray(arg, dtype=np.float64) for arg in args if np.ndim(arg) != 0]
            positional = [arg for arg in args if np.ndim(arg) == 0]
            extras = EXTRA_TA_OPTIONS.get(name, ())
            keys = extras if name in {"STOCHF", "ULTOSC", "OBV"} else ("timeperiod", *extras)
            options = []
            for i, key in enumerate(keys):
                default = period_defaults.get(name, 30) if key == "timeperiod" else TA_OPTIONS_DEFAULTS[key]
                options.append(float(positional[i] if i < len(positional) else params.pop(key, default)))
            if params:
                raise TypeError(f"Unsupported TA options for {name}: {sorted(params)}")
            size = len(series[0])
            if any(len(values) != size for values in series):
                raise ValueError(f"Unaligned TA inputs for {name}")
            first = np.flatnonzero(np.logical_and.reduce([np.isfinite(values) for values in series]))
            count = outputs.get(name, 1)
            aligned = tuple(np.full(size, np.nan) for _ in range(count))
            if first.size:
                offset = int(first[0])
                values = to_js([column[offset:].tolist() for column in series])
                reply = calculateTa(name, values, to_js(options), count).to_py()
                for col, result in zip(aligned, reply[1:]):
                    begin = offset + int(reply[0])
                    col[begin:begin + len(result)] = result
            return aligned[0] if count == 1 else aligned
        return calculate

    abstract = module("talib.abstract", **{name: build(name) for name in functions})
    module("talib", abstract=abstract, **vars_functions(abstract, functions))


def vars_functions(source, names):
    return {name: getattr(source, name) for name in names}


def import_strategy():
    try:
        import talib.abstract
    except ImportError:
        install_talib_bridge()
    # The dataframe entry API uses no exchange, order persistence or cache.
    # Shims keep those optional bot interfaces outside the browser adapter.
    if "rapidjson" not in sys.modules:
        module("rapidjson", load=json.load, dump=json.dump, loads=json.loads, dumps=json.dumps)
    module("freqtrade")
    module("freqtrade.strategy", merge_informative_pair=merge_informative_pair)
    module("freqtrade.strategy.interface", IStrategy=type("IStrategy", (), {}))
    module("freqtrade.persistence", Trade=type("Trade", (), {}), Order=type("Order", (), {}))
    from NostalgiaForInfinityX8 import NostalgiaForInfinityX8
    return NostalgiaForInfinityX8


STRATEGY = import_strategy()


def run_signals(payload_json):
    payload = json.loads(payload_json)
    quote = payload["quote"]
    futures = payload["futures"]
    pair = payload["pair"] + (f":{quote}" if futures else "")
    strategy = STRATEGY.__new__(STRATEGY)
    runmode = SimpleNamespace(value="plot")
    strategy.config = {
        "stake_currency": quote, "max_open_trades": 6,
        "trading_mode": "futures" if futures else "spot", "runmode": runmode,
    }
    strategy.is_futures_mode = futures
    strategy.can_short = futures

    def dataframe(rows):
        result = pd.DataFrame(rows, columns=["date", "open", "high", "low", "close", "volume"])
        result["date"] = pd.to_datetime(result["date"], unit="ms", utc=True)
        return result

    candles = {(pair, frame): dataframe(rows) for frame, rows in payload["market"].items()}
    btc_pair = strategy.btc_informative_pair()
    candles.update({(btc_pair, frame): dataframe(rows) for frame, rows in payload["btc"].items()})
    strategy.dp = SimpleNamespace(
        get_pair_dataframe=lambda pair, timeframe: candles[pair, timeframe].copy(),
        runmode=runmode,
    )
    base = strategy.dp.get_pair_dataframe(pair, "5m")
    base = strategy.populate_indicators(base, {"pair": pair})
    signals = strategy.populate_entry_trend(base, {"pair": pair})
    signals = signals.iloc[strategy.startup_candle_count:]
    records = []
    for date, long_entry, short_entry, tag in signals[["date", "enter_long", "enter_short", "enter_tag"]].itertuples(index=False, name=None):
        if long_entry and not short_entry:
            records.append([date.value // 1_000_000, 1, tag.strip()])
        elif futures and short_entry and not long_entry:
            records.append([date.value // 1_000_000, -1, tag.strip()])
    return json.dumps({"version": strategy.version(), "signals": records})

