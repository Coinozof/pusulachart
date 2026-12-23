const operations = {
  crossing: (previous, current, level) => previous < level && current >= level || previous > level && current <= level,
  crossing_up: (previous, current, level) => previous < level && current >= level,
  crossing_down: (previous, current, level) => previous > level && current <= level,
  greater: (_, current, level) => current > level,
  less: (_, current, level) => current < level
};

export function normalizeRules(input) {
  if (!Array.isArray(input) || input.length > 60) throw new Error('En fazla 60 alarm eşitlenebilir.');
  const rules = new Map();
  for (const row of input) {
    if (!row || typeof row.id !== 'string' || !/^al_[a-z0-9_]{1,60}$/i.test(row.id)
        || typeof row.symbol !== 'string' || !/^[A-Z0-9]{3,20}(?:\.P)?$/.test(row.symbol)
        || !Object.hasOwn(operations,row.op) || !['once','every','minute'].includes(row.trigger)
        || !Number.isFinite(row.level) || row.level <= 0 || !Number.isFinite(row.expires)) throw new Error('Geçersiz alarm kuralı.');
    rules.set(row.id, {
      id:row.id, symbol:row.symbol, op:row.op, trigger:row.trigger, level:row.level,
      expires:row.expires, name:String(row.name || row.symbol).slice(0,100),
      sound:row.sound !== false
    });
  }
  return Array.from(rules.values());
}

export function matchRule(rule, previous, current, now, last) {
  if (!Number.isFinite(previous) || !Number.isFinite(current) || previous === current
      || rule.expires && now >= rule.expires || rule.trigger === 'once' && last
      || rule.trigger === 'minute' && last && now - last < 60000) return false;
  return operations[rule.op](previous,current,rule.level);
}

export function matchPriceSample(rule, state, price, now) {
  if (!Number.isFinite(price) || price <= 0 || (rule.expires && rule.expires <= now)) return false;
  if (now - state.sample < 150_000) return matchRule(rule,state.price,price,now,state.last);
  // Threshold alarms can already be satisfied when armed. Crossings need two recent observations.
  return !state.sample && !state.last &&
    (rule.op === 'greater' && price > rule.level || rule.op === 'less' && price < rule.level);
}

export function ruleSignature(rule) {
  return JSON.stringify([rule.symbol,rule.op,rule.trigger,rule.level,rule.expires]);
}
