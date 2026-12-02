// Authoritative menu catalog & default settings for server-side price calculation.
const PICKUP_CONFIG = {
  timeZone: "Asia/Kolkata",
  openMins: 10 * 60,
  closeMins: 20 * 60,
  openLabel: "10:00 AM",
  closeLabel: "8:00 PM",
  hoursLabel: "10:00 AM – 8:00 PM",
  leadHours: 4,
  slots: [
    { id: "11:00-13:00", label: "11:00 AM – 1:00 PM (Lunch)", startMins: 11 * 60, endMins: 13 * 60 },
    { id: "13:00-15:00", label: "1:00 PM – 3:00 PM (Afternoon)", startMins: 13 * 60, endMins: 15 * 60 },
    { id: "16:30-18:30", label: "4:30 PM – 6:30 PM (Evening Snacks)", startMins: 16 * 60 + 30, endMins: 18 * 60 + 30 },
    { id: "18:00-20:00", label: "6:00 PM – 8:00 PM (Dinner)", startMins: 18 * 60, endMins: 20 * 60 }
  ]
};

const DEFAULT_SETTINGS = {
  upiId: "9075312314@upi",
  payeeName: "Suvis Crazy Kitchen",
  whatsappPhone: "919075312314",
  isOpen: true,
  businessHours: `${PICKUP_CONFIG.hoursLabel} (Pre-Orders Only)`,
  holidayNotice: "",
  preOrderLeadHours: PICKUP_CONFIG.leadHours,
  pickupConfig: PICKUP_CONFIG,
  notice: "★ Customisation Available on All Orders • Pristine Prolife Phase 1, Wakad, Pune ★"
};

const DEFAULT_MENU = [
  {
    id: "main-course",
    name: "Indian Main Course (Sabji & Dal)",
    short: "Main Course",
    badge: "By Weight",
    blurb: "Shahi Paneer, Kadai Paneer, Malai Kofta, Dal Makhani & more",
    items: [
      { id: "shahi-paneer", name: "Shahi Paneer", note: "Rich creamy restaurant-style gravy", available: true, variants: [{ label: "250 gm", price: 300 }, { label: "500 gm", price: 500 }, { label: "1 kg", price: 900 }] },
      { id: "kadai-paneer", name: "Kadai Paneer", note: "Spiced paneer tossed with bell peppers", available: true, variants: [{ label: "250 gm", price: 250 }, { label: "500 gm", price: 450 }, { label: "1 kg", price: 800 }] },
      { id: "paneer-tikka-masala", name: "Paneer Tikka Masala", note: "Chargrilled paneer in velvety spiced gravy", available: true, variants: [{ label: "250 gm", price: 320 }, { label: "500 gm", price: 550 }, { label: "1 kg", price: 1000 }] },
      { id: "dum-aloo", name: "Dum Aloo", note: "Slow-cooked baby potatoes in aromatic gravy", available: true, variants: [{ label: "250 gm", price: 240 }, { label: "500 gm", price: 420 }, { label: "1 kg", price: 750 }] },
      { id: "kaju-masala", name: "Kaju Masala", note: "Roasted cashews simmered in royal masala", available: true, variants: [{ label: "250 gm", price: 300 }, { label: "500 gm", price: 500 }, { label: "1 kg", price: 900 }] },
      { id: "veg-kofta", name: "Veg Kofta", note: "Soft vegetable koftas in rich homemade gravy", available: true, variants: [{ label: "250 gm", price: 300 }, { label: "500 gm", price: 500 }, { label: "1 kg", price: 900 }] },
      { id: "malai-kofta", name: "Malai Kofta", note: "Creamy melt-in-mouth paneer kofta curry", available: true, variants: [{ label: "250 gm", price: 300 }, { label: "500 gm", price: 500 }, { label: "1 kg", price: 900 }] },
      { id: "dal-tadka", name: "Dal Tadka", note: "Yellow lentils finished with desi ghee tadka", available: true, variants: [{ label: "250 gm", price: 220 }, { label: "500 gm", price: 400 }, { label: "1 kg", price: 700 }] },
      { id: "dal-makhani", name: "Dal Makhani", note: "Slow-simmered creamy black lentils with butter", available: true, variants: [{ label: "250 gm", price: 300 }, { label: "500 gm", price: 500 }, { label: "1 kg", price: 900 }] }
    ]
  },
  {
    id: "breads",
    name: "Breads & Parathas",
    short: "Breads",
    badge: "Per Piece",
    blurb: "Soft Chapatis, Lachcha Paratha, Aloo & Paneer Parathas",
    items: [
      { id: "chapati-plain", name: "Chapati (Without Ghee)", note: "Soft whole-wheat phulka", available: true, variants: [{ label: "1 pc", price: 20 }] },
      { id: "chapati-ghee", name: "Chapati (With Ghee)", note: "Brushed with pure desi ghee", available: true, variants: [{ label: "1 pc", price: 25 }] },
      { id: "triangle-paratha", name: "Triangle Paratha", note: "Flaky homestyle tawa paratha", available: true, variants: [{ label: "1 pc", price: 35 }] },
      { id: "lachcha-paratha", name: "Lachcha Paratha", note: "Crispy multi-layered paratha", available: true, variants: [{ label: "1 pc", price: 50 }] },
      { id: "aloo-paratha", name: "Aloo Paratha", note: "Minimum order quantity: 2 pcs (₹100/pc)", moq: 2, available: true, variants: [{ label: "Per pc (MOQ 2)", price: 100 }] },
      { id: "paneer-paratha", name: "Paneer Paratha", note: "Minimum order quantity: 2 pcs (₹120/pc)", moq: 2, available: true, variants: [{ label: "Per pc (MOQ 2)", price: 120 }] }
    ]
  },
  {
    id: "biryani",
    name: "Biryani & Rice Specials",
    short: "Biryani & Rice",
    badge: "By Weight",
    blurb: "Aromatic Veg Biryani, Paneer Biryani & Italian Herb Rice",
    items: [
      { id: "veg-biryani", name: "Veg Biryani", note: "1 kg • Serves 2–3 people", available: true, variants: [{ label: "1 kg", price: 600 }] },
      { id: "paneer-biryani", name: "Paneer Biryani", note: "1 kg • Serves 2–3 people", available: true, variants: [{ label: "1 kg", price: 700 }] },
      { id: "herb-rice", name: "Italian Herb Rice with Paneer", note: "400 gm • Fragrant herbed rice & paneer", available: true, variants: [{ label: "400 gm", price: 250 }] }
    ]
  },
  {
    id: "street-food",
    name: "Street Food & Chaat Classics",
    short: "Street Food",
    badge: "Plate & By Weight",
    blurb: "Buttery Pav Bhaji, Chole Rice & Dahi Bhalla",
    items: [
      { id: "pav-bhaji", name: "Pav Bhaji", note: "Plate includes 1 Jodi Pav • Extra Pav ₹20/jodi", available: true, variants: [{ label: "Plate (1 Jodi Pav)", price: 150 }, { label: "1 kg Bhaji", price: 450 }, { label: "Extra Pav (1 Jodi)", price: 20 }] },
      { id: "chole-rice", name: "Chole Rice", note: "400 gm hearty combo plate", available: true, variants: [{ label: "400 gm Plate", price: 200 }] },
      { id: "dahi-bhalla", name: "Dahi Bhalla", note: "2 pcs per plate with sweet & tangy chutneys", available: true, variants: [{ label: "Plate (2 pcs)", price: 100 }] }
    ]
  },
  {
    id: "chinese",
    name: "Indo-Chinese Corner",
    short: "Indo-Chinese",
    badge: "Plate & By Weight",
    blurb: "Veg Hakka Noodles, Fried Rice, Manchurian & Chilli Paneer",
    items: [
      { id: "hakka-noodles", name: "Veg Hakka Noodles", note: "Available per plate (250 gm) & by weight", available: true, variants: [{ label: "250 gm Plate", price: 120 }, { label: "1 kg", price: 450 }] },
      { id: "fried-rice", name: "Veg Fried Rice", note: "Available per plate & by weight", available: true, variants: [{ label: "Per Plate", price: 140 }, { label: "1 kg", price: 450 }] },
      { id: "manchurian", name: "Veg Manchurian", note: "5 pcs per plate", available: true, variants: [{ label: "Plate (5 pcs)", price: 120 }] },
      { id: "chilli-paneer", name: "Chilli Paneer", note: "5 pcs per plate", available: true, variants: [{ label: "Plate (5 pcs)", price: 150 }] }
    ]
  },
  {
    id: "pasta-snacks",
    name: "Pasta & Cafe Snacks",
    short: "Pasta & Snacks",
    badge: "Per Plate / Piece",
    blurb: "Red/White/Pink Pasta, Korean Bun, Burgers & Cheese Balls",
    items: [
      { id: "red-pasta", name: "Red Sauce Pasta", note: "300 gm tangy arrabbiata pasta", available: true, variants: [{ label: "300 gm", price: 150 }] },
      { id: "white-pasta", name: "White Sauce Pasta", note: "300 gm rich creamy alfredo pasta", available: true, variants: [{ label: "300 gm", price: 170 }] },
      { id: "pink-pasta", name: "Pink Sauce Pasta", note: "300 gm creamy tomato-cheese blend", available: true, variants: [{ label: "300 gm", price: 180 }] },
      { id: "korean-bun", name: "Korean Bun", note: "1 pc soft garlic-cream cheese bun", available: true, variants: [{ label: "1 pc", price: 120 }] },
      { id: "garlic-bread", name: "Garlic Bread", note: "2 pcs crisp buttery garlic toast", available: true, variants: [{ label: "2 pcs", price: 100 }] },
      { id: "cheese-balls", name: "Cheese Balls", note: "5 pcs golden melted-cheese bites", available: true, variants: [{ label: "5 pcs", price: 100 }] },
      { id: "veg-burger", name: "Veg Tikki Burger", note: "1 pc loaded homemade veg tikki burger", available: true, variants: [{ label: "1 pc", price: 120 }] },
      { id: "aloo-burger", name: "Aloo Tikki Burger", note: "1 pc crispy spiced aloo tikki burger", available: true, variants: [{ label: "1 pc", price: 90 }] }
    ]
  },
  {
    id: "desserts",
    name: "Desserts — ★ Our Specialty",
    short: "★ Desserts",
    badge: "★ OUR SPECIALTY",
    specialty: true,
    blurb: "Signature Gulab Jamun Pudding & Fresh Fruit Custard",
    items: [
      { id: "gulab-jamun-pudding", name: "Gulab Jamun Pudding", note: "500 gm serves 4–6 • 1 kg serves 8–10", available: true, variants: [{ label: "Per Cup", price: 100 }, { label: "500 gm", price: 450 }, { label: "1 kg", price: 800 }] },
      { id: "fruit-custard", name: "Fruit Custard", note: "Chilled creamy custard with fresh seasonal fruits", available: true, variants: [{ label: "Per Cup", price: 80 }, { label: "250 gm", price: 150 }, { label: "500 gm", price: 300 }, { label: "1 kg", price: 500 }] }
    ]
  },
  {
    id: "shakes",
    name: "Chilled Shakes & Beverages",
    short: "Shakes",
    badge: "200 ml",
    blurb: "Chilled Choco Shake, Paan Shake & Cold Coffee",
    items: [
      { id: "choco-shake", name: "Chilled Choco Shake", note: "200 ml rich chocolate shake", available: true, variants: [{ label: "200 ml", price: 100 }] },
      { id: "paan-shake", name: "Paan Shake", note: "200 ml refreshing Kolkata paan blend", available: true, variants: [{ label: "200 ml", price: 100 }] },
      { id: "cold-coffee", name: "Cold Coffee", note: "200 ml thick café-style cold coffee", available: true, variants: [{ label: "200 ml", price: 130 }] }
    ]
  }
];

module.exports = { PICKUP_CONFIG, DEFAULT_SETTINGS, DEFAULT_MENU };
