import { useSyncExternalStore } from "react";

const ne: Record<string,string> = { "Cancel":"रद्द", "Name":"नाम", "Optional":"ऐच्छिक", "Unit":"एकाइ", "Description":"विवरण", "Email":"इमेल", "Password":"पासवर्ड", "Save":"सेभ गर्नुहोस्", "Date":"मिति", "Edit":"सच्याउनुहोस्", "Delete":"हटाउनुहोस्", "Items":"सामानहरू", "Category":"वर्ग", "Categories":"वर्गहरू", "Amount":"रकम", "Paid":"तिरेको", "Price":"मूल्य", "Status":"अवस्था", "Actions":"कार्य", "Customer":"ग्राहक", "Note (optional)":"कैफियत (ऐच्छिक)", "New Bill":"नयाँ बिल", "Confirm bill":"बिल पक्का गर्नुहोस्", "Save as draft":"ड्राफ्ट राख्नुहोस्", "Save as Draft":"ड्राफ्ट राख्नुहोस्", "No bills found":"कुनै बिल भेटिएन", "Bill History":"पुराना बिलहरू", "All Status":"सबै अवस्था", "Confirmed":"पक्का", "Cancelled":"रद्द भएको", "Reset":"खाली गर्नुहोस्", "Search":"खोज्नुहोस्", "Loading bills...":"बिल खुल्दैछ...", "Create your first bill":"पहिलो बिल बनाउनुहोस्", "Delete bill?":"बिल हटाउने हो?", "Share on WhatsApp":"WhatsApp मा पठाउनुहोस्", "Edit Bill":"बिल सच्याउनुहोस्", "Customer Information":"ग्राहकको विवरण", "Customer Name":"ग्राहकको नाम", "+ New customer":"+ नयाँ ग्राहक", "Edit customer":"ग्राहक सच्याउनुहोस्", "Delete customer":"ग्राहक हटाउनुहोस्", "Register New Customer":"नयाँ ग्राहक थप्नुहोस्", "Edit Customer":"ग्राहक सच्याउनुहोस्", "Current Balance":"हालको बाँकी", "Total Credit":"जम्मा उधारो", "Total Paid":"जम्मा भुक्तानी", "Balance Due":"तिर्न बाँकी", "Transaction Ledger":"लेनदेनको हिसाब", "Reason":"कारण", "Go back":"पछाडि जानुहोस्", "Adjust stock":"स्टक मिलाउनुहोस्", "Stock history":"स्टकको विवरण", "Load more":"थप हेर्नुहोस्", "Add Category":"वर्ग थप्नुहोस्", "Edit Category":"वर्ग सच्याउनुहोस्", "No categories found":"कुनै वर्ग भेटिएन", "Low Stock Alert":"स्टक सकिन लागेको सूचना", "Select category":"वर्ग छान्नुहोस्", "Change password":"पासवर्ड फेर्नुहोस्", "Current Password":"अहिलेको पासवर्ड", "Current password":"अहिलेको पासवर्ड", "New Password":"नयाँ पासवर्ड", "New password":"नयाँ पासवर्ड", "Confirm New Password":"नयाँ पासवर्ड फेरि लेख्नुहोस्", "Confirm new password":"नयाँ पासवर्ड फेरि लेख्नुहोस्", "Sign out":"बाहिरिनुहोस्", "Logout":"बाहिरिनुहोस्", "Store Setup":"पसलको विवरण", "Store details":"पसलको विवरण", "My Account":"मेरो खाता", "Profile Details":"मेरो विवरण", "Account":"खाता", "Settings":"सेटिङ", "About":"एपबारे", "Version":"संस्करण", "More":"थप", "Needs attention":"ध्यान दिनुपर्ने", "Low stock":"सकिन लागेको", "Draft bills":"ड्राफ्ट बिल", "Restock soon":"फेरि मगाउनुपर्ने", "See all":"सबै हेर्नुहोस्", "From khata":"खाताबाट छान्नुहोस्", "Pick from products":"सामानबाट छान्नुहोस्", "Add another item":"अर्को सामान थप्नुहोस्", "Amount paid now (Rs.)":"अहिले तिरेको (रु.)", "Choose product":"सामान छान्नुहोस्", "Sign in":"लग इन", "Forgot password?":"पासवर्ड बिर्सनुभयो?", "Continue with Google":"Google बाट अगाडि बढ्नुहोस्",  "Customer name":"ग्राहकको नाम", "Date, address, PAN, note":"मिति, ठेगाना, प्यान, कैफियत", Address:"ठेगाना", Note:"कैफियत", "Search product":"सामान खोज्नुहोस्", Item:"सामान", Quantity:"परिमाण", Rate:"दर", "Other item":"अर्को सामान थप्नुहोस्", Total:"जम्मा", "Paid now":"अहिले तिरेको", Full:"पूरै", Remaining:"बाँकी", Draft:"ड्राफ्ट", "Save bill":"बिल सेभ गर्नुहोस्", Dashboard:"ड्यासबोर्ड", Home:"गृह", Products:"सामान", Bills:"बिलहरू", "New bill":"नयाँ बिल", "Customers Khata":"ग्राहक खाता", Khata:"खाता", "Sales received today":"आज प्राप्त बिक्री रकम", "Total received":"जम्मा प्राप्त रकम", "Customers owe":"ग्राहकबाट उठ्न बाँकी", "Find khata by name or phone":"नाम वा फोनबाट खाता खोज्नुहोस्", "No dues found":"बाँकी रकम भेटिएन", Loading:"लोड हुँदैछ", "Could not load. Refresh to try again.":"लोड हुन सकेन। पेज रिफ्रेस गर्नुहोस्।" };

let state = { theme: "light", lang: "en" };
try { state = { ...state, ...JSON.parse(localStorage.getItem("prefs") || "{}") }; } catch { /* defaults */ }
const subs = new Set<() => void>();
const apply = () => { document.documentElement.dataset.theme = state.theme; document.documentElement.lang = state.lang; };
apply();
const set = (p: Partial<typeof state>) => {
  state = { ...state, ...p }; apply();
  try { localStorage.setItem("prefs", JSON.stringify(state)); } catch { /* ignore */ }
  subs.forEach((f) => f());
};
export const tr = (k: string) => (state.lang === "ne" ? ne[k] ?? k : k);
export const setLang = (lang: string) => { set({ lang }); };
export function usePrefs() {
  const s = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => state);
  return { ...s, t: (k: string) => (s.lang === "ne" ? ne[k] ?? k : k) };
}
export function PrefToggles() {
  const { theme, lang } = usePrefs();
  const c = "inline-flex items-center justify-center rounded-lg border border-border bg-secondary text-text-primary px-3 py-2 text-sm whitespace-nowrap";
  return (
    <div className="flex items-center gap-2">
      <button type="button" className={c} onClick={() => setLang(lang === "en" ? "ne" : "en")}>
        {lang === "en" ? "नेपाली" : "English"}
      </button>
      <button type="button" className={c} onClick={() => set({ theme: theme === "light" ? "dark" : "light" })}>
        {theme === "light" ? "Dark" : "Light"}
      </button>
    </div>
  );
}
