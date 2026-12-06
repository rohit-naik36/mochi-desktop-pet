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

module.exports = { stripSubmenuTips };
