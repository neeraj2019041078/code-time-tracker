# Code Time Tracker

Track kitna time aap kis programming language mein bita rahe ho — **100% local**, koi API key nahi, koi internet nahi, koi data kahin bhejta nahi.

## Features
- Status bar mein live timer ("⏱ 1h 23m today")
- "Show My Weekly Coding Report" command → sundar bar chart + language-wise breakdown
- Sara data VSCode ke andar hi store hota hai (`globalState`), kabhi bhi reset kar sakte ho

---

## Kaise Chalayein (Test Karna)

1. **VSCode kholo** is folder ko (`code-time-tracker`)
2. Terminal mein kuch install nahi karna — ye extension bina kisi npm package ke chalta hai
3. Press **F5** (ya top menu se Run > Start Debugging)
4. Ek naya window khulega — "Extension Development Host"
5. Us window mein koi bhi file kholo, kuch coding karo
6. Neeche-left status bar mein timer dikhega
7. Us par click karo, ya `Ctrl+Shift+P` → "Show My Weekly Coding Report" type karo

Bas! Ye turant kaam karega, koi setup nahi chahiye.

---

## Publish Karna (VSCode Marketplace pe)

1. Publisher account banao: https://marketplace.visualstudio.com/manage
2. `package.json` mein `"publisher"` field apna actual publisher name se replace karo
3. Icon add karo (optional but recommended — 128x128 png, `package.json` mein `"icon": "icon.png"` add karo)
4. Terminal mein:
   ```bash
   npm install -g vsce
   vsce login <your-publisher-name>
   vsce publish
   ```
5. Kuch minutes mein live ho jayega marketplace pe, free download link milega share karne ke liye

---

## LinkedIn Post Ke Liye Tips

- Record a **10-15 second screen recording** (GIF ya video) — code likho, status bar timer dikhao, phir report webview kholo
- Post angle jo achha kaam karta hai:
  > "Maine ek VSCode extension banaya jo automatically track karta hai ki main kaunsi language mein kitna time bita raha hoon — 100% local, koi API key ya internet ki zaroorat nahi. Poora open source hai, link comments mein."
- "Privacy-first" aur "no API key needed" wali baat highlight karo — developers isko trust karte hain
- Marketplace link + GitHub repo link comment mein daalo

---

## Aage Kya Add Kar Sakte Ho (v2 ideas)
- Export report as image/PDF
- Daily goal set karna + notification jab pura ho jaye
- GitHub commit count ke saath correlate karna
- "Streak" counter (Duolingo jaisa) — consecutive days coding
