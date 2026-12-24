/** The session flag of the opening gate (EntryGate): set once a choice is made, or the app was opened on another page. */
export const ENTRY_KEY = "rod-entered";
/**
 * Run before paint (in the root layout): opened on any page but the home page, or chosen already this session, the gate
 * stays hidden (`html[data-entered]`, see globals.css), with no flash of it.
 */
export const ENTRY_SCRIPT = `try{var k=${JSON.stringify(ENTRY_KEY)};if(location.pathname!=="/")sessionStorage.setItem(k,"1");if(sessionStorage.getItem(k))document.documentElement.dataset.entered="1"}catch(e){}`;
