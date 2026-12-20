// Menu template rules. Pure: no Electron, so it can be unit-tested.
// On macOS a tooltip appears beside the item, exactly where its submenu
// opens, so the submenu hides it. Drop tooltips from any item that has a
// submenu (at any depth); leaf items keep theirs.
function stripSubmenuTips(items) {
  return items.map((it) => {
    if (!it || !Array.isArray(it.submenu)) return it;
    const { toolTip, ...rest } = it;
    return { ...rest, submenu: stripSubmenuTips(it.submenu) };
  });
}

// Sleep schedule submenu: the bedtimes and "night shifts" are one choice.
// Electron treats radio items between separators as separate groups and
// ticks the first item of a group with nothing checked, so a separator
// before "night shifts" left "Bedtime 10 pm" ticked beside it. Keep all
// five in one group, with exactly one checked. labelFor(h) gives a bedtime's
// label; pick(schedule, hour) is called on click.
const BEDTIMES = [22, 23, 0, 1];
function scheduleItems({ schedule, bedtime }, { labelFor, nightLabel, pick }) {
  const night = schedule === 'night';
  const bed = BEDTIMES.includes(bedtime) ? bedtime : 23;
  return [
    ...BEDTIMES.map((h) => ({
      label: labelFor(h), type: 'radio', checked: !night && bed === h, click: () => pick('day', h),
    })),
    { label: nightLabel, type: 'radio', checked: night, click: () => pick('night') },
  ];
}

module.exports = { stripSubmenuTips, scheduleItems, BEDTIMES };
