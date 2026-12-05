# Zad | زاد — Reusable meals, one station

**▶ Live demo: https://zad-prototype.onrender.com**

**📊 Pitch deck: [Zad-Pitch-Deck.pptx](Zad-Pitch-Deck.pptx)**

Zad is a smart food station for food trucks that serves meals in **reusable containers** instead of single-use plastic. You order on the station's screen and type your mobile number, with no app to download. While the meal heats, a little game keeps you busy. The meal then comes out in the pick-up tray with a steel cutlery set. When you're done, you return the container at the same station, get your deposit back and collect stamps, which arrive by **SMS**. The station washes and sanitises the container for the next meal.

NextGen Founders Hackathon · Track 02 — Circular Materials · Proof of concept (interactive prototype)

> Everything runs in the browser. Payments, refunds, hardware sensors and cleaning are **simulated**; no real money is charged and no account or password is needed.

---

## How to try it (judges)

Open **https://zad-prototype.onrender.com** on a **laptop or desktop** (Chrome, Edge or Safari). The screen shows three things side by side:

| Part | What it is |
|---|---|
| **The Zad station** (left) | The kiosk touch-screen, return unit, ad screen and pick-up tray |
| **Zad Drinks** (small machine) | A *future idea*: drinks in stainless-steel cups. Click it to read more |
| **Customer's phone** (middle phone) | Text messages (SMS) from Zad: receipt, stamps and offers. Customers need no app |
| **Zad Business app** (right phone) | The app for food-truck partners |

### Option 1: guided tour (recommended, ~3 min)
Click **▶ Start presentation** at the top. It walks you step by step through ordering, a mini-game while the meal heats, pick-up, returning a container, refunds, SMS stamps and offers, the partner app, advertising and the future drinks machine. Use **Next →** to move on.

### Option 2: try it yourself
A moving 👆 finger on the station screen shows you what to tap next (you can hide it with **👆 Hide hints**).

1. **Order a meal:** on the station screen tap **Start order** → pick dishes → **Next** → type any 8-digit mobile number (e.g. `55123456`) → pay (card / Apple Pay are simulated). The receipt arrives as an SMS on the customer's phone.
2. **Play while it heats:** the screen shows the meal's progress (0% → 100%) and one of **five random mini-games**: Hungry Snake, Colour Sort, Catch the Food, Memory Match or Food Pop. Tap **🎲 Another game** to switch. Then *"Your order is ready"*, and the meal and a steel cutlery set drop into the pick-up tray.
3. **Pick it up:** click the glowing tray. The station locks new orders until the meal is collected, then says *"Thank you, enjoy your meal!"*
4. **Return the container:** tap **Return Your Container** (or use the small return unit on the left). The barcode is scanned, the full QAR 5 deposit is refunded, a stamp is added and an SMS says how many stamps you have. After 5 stamps, your 6th meal is QAR 5 off.
5. **Business phone:** see stock for every machine, refill a dish when it runs low, view sales, **book an ad** that appears on the station screen, and **text an offer** to Zad customers.

### Extra things to try
- **🌐 Language:** the globe button in the top bar switches the whole demo between **English and Arabic**.
- **⟳ 360°:** see the station from every side (front, return side, back, ad side). Drag to rotate.
- **🔍 Enlarge phone:** open either phone full-size.
- **Zad Drinks (future idea):** the small machine next to the station shows where Zad goes next: karak, hibiscus and cold drinks in steel cups that are returned, washed and reused.
- **Reset:** the demo saves its data in your browser. To start fresh, clear the site data or open the link in a private window.

---

## Run the code locally

No installation or build step is needed; it is plain HTML, CSS and JavaScript.

**With Node.js (recommended)**
```bash
git clone https://github.com/hey-ssssss/Zad-prototype.git
cd Zad-prototype/demo-website
node serve.js
```
Then open **http://localhost:5110** in your browser. (On Windows you can also double-click `demo-website/Start Zad.bat`.)

**With Python instead**
```bash
cd Zad-prototype/demo-website
python -m http.server 5110
```
Then open **http://localhost:5110**.

> Please use a local server as shown. Opening `index.html` directly from the file system may block the two phone previews.

An internet connection is used only for fonts and the QR-code library; the demo still works offline with fallbacks.

---

## Project structure

```
README.md               this file
Zad-Pitch-Deck.pptx     our pitch deck (8 slides)
demo-website/           the live demo website (all the code)
  index.html        entry page
  css/styles.css    all styles (station, phones, 360° model)
  js/db.js          simulated backend: orders, stock, containers, refunds, stamps, SMS (saved in localStorage)
  js/machines.js    station screens: ordering, heating, pick-up, returns, ads
  js/minigames.js   the five mini-games shown while the meal heats
  js/showcase.js    the main page: station, SMS phone, drinks machine, 360° model, guided tour
  js/customer.js    customer web screens (not used in the main demo: customers use SMS)
  js/partner.js     Zad Business (food-truck partner) app
  js/i18n.js        English ↔ Arabic for the phone screens
  js/ui.js          shared UI helpers (icons, QR, cutlery, containers)
  js/app.js         routing and app shell
  serve.js          tiny local web server (no dependencies)
```
