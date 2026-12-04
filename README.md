# Zad | زاد — Reusable meals, one station

**▶ Live demo: https://hey-ssssss.github.io/Zad-prototype/**

Zad is a smart food station for food trucks that serves meals in **reusable containers** instead of single-use plastic. You order at the machine or on your phone. The meal is heated and comes out in the pick-up tray with a steel cutlery set. When you're done, you return the container at the same station, get your deposit back and collect loyalty stamps. The station washes and sanitises the container for the next meal.

NextGen Founders Hackathon · Track 02 — Circular Materials · Proof of concept (interactive prototype)

> Everything runs in the browser. Payments, refunds, hardware sensors and cleaning are **simulated**; no real money is charged and no account or password is needed.

---

## How to try it (judges)

Open the live link above on a **laptop or desktop** (Chrome, Edge or Safari). The screen shows three things side by side:

| Part | What it is |
|---|---|
| **The Zad station** (left) | The kiosk touch-screen, return unit, ad screen and pick-up tray |
| **Customer app** (middle phone) | The app for people ordering food |
| **Zad Business app** (right phone) | The app for food-truck partners |

### Option 1: guided tour (recommended, ~3 min)
Click **▶ Start presentation** at the top. It walks you step by step through ordering, heating and pick-up, returning a container, refunds, stamps, the partner app and advertising. Use **Next →** to move on.

### Option 2: try it yourself
1. **Order a meal:** on the station screen tap **Start order** → pick dishes → **Next** → pay (card / Apple Pay are simulated).
2. **Watch it get ready:** a progress screen shows the meal heating (20% → 100%), then *"Your order is ready"*. The meal and a steel cutlery set drop into the pick-up tray.
3. **Pick it up:** click the glowing tray. The station locks new orders until the meal is collected, then says *"Thank you, enjoy your meal!"*
4. **Return the container:** tap **Return Your Container** (or use the small return unit on the left). The barcode is scanned, the deposit (QAR 4) is refunded and a stamp is added.
5. **Customer phone:** sign in with a demo account (no password), see stamps, active containers, refunds and nearby stations.
6. **Business phone:** see stock for every machine, refill a dish when it runs low, view sales, and **book an ad** that appears on the station screen.

### Extra things to try
- **🌐 Language:** the globe button in the top bar switches the whole demo between **English and Arabic**. On the customer phone the language is also in **Profile**.
- **⟳ 360°:** see the station from every side (front, return side, back, ad side). Drag to rotate.
- **🔍 Enlarge phone:** open either phone full-size.
- **Reset:** the demo saves its data in your browser. To start fresh, clear the site data or open the link in a private window.

---

## Run the code locally

No installation or build step is needed; it is plain HTML, CSS and JavaScript.

**With Node.js (recommended)**
```bash
git clone https://github.com/hey-ssssss/Zad-prototype.git
cd Zad-prototype
node serve.js
```
Then open **http://localhost:5110** in your browser. (On Windows you can also double-click `Start Zad.bat`.)

**With Python instead**
```bash
cd Zad-prototype
python -m http.server 5110
```
Then open **http://localhost:5110**.

> Please use a local server as shown. Opening `index.html` directly from the file system may block the two phone previews.

An internet connection is used only for fonts and the QR-code library; the demo still works offline with fallbacks.

---

## Project structure

```
index.html        entry page
css/styles.css    all styles (station, phones, 360° model)
js/db.js          simulated backend: orders, stock, containers, refunds, stamps (saved in localStorage)
js/machines.js    station screens: ordering, heating, pick-up, returns, ads
js/showcase.js    the Machine + Phone page, 360° model and guided tour
js/customer.js    customer app screens
js/partner.js     Zad Business (food-truck partner) app
js/i18n.js        English ↔ Arabic for the phone apps
js/ui.js          shared UI helpers (icons, QR, cutlery, containers)
js/app.js         routing and app shell
serve.js          tiny local web server (no dependencies)
```
