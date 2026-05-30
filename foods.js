// Logster Embedded Food Database
// Values are generally per 100g unless otherwise specified by typical serving sizes.
// Micronutrients are tracked in typical daily units:
// - Iron: mg (target ~8-18mg)
// - Vitamin D: mcg (target ~15mcg / 600 IU)
// - Calcium: mg (target ~1000mg)
// - Zinc: mg (target ~8-11mg)
// - Magnesium: mg (target ~310-420mg)
// - Vitamin B12: mcg (target ~2.4mcg)
// - Vitamin C: mg (target ~75-90mg)

const FOOD_DATABASE = [
  // --- INDIAN STAPLES & SIDES ---
  {
    name: "Roti (Chapati)",
    aliases: ["roti", "rotis", "chapati", "chapatis", "phulka", "phulki"],
    category: "Indian Staple",
    servingSize: 40, // 1 medium roti is ~40g
    servingUnit: "piece",
    calories: 120,
    protein: 3.5,
    carbs: 22,
    fat: 0.5,
    fibre: 3.0,
    iron: 1.5,
    vitaminD: 0,
    calcium: 15,
    zinc: 0.6,
    magnesium: 45,
    b12: 0,
    vitaminC: 0
  },
  {
    name: "Dal (Cooked)",
    aliases: ["dal", "daal", "lentils", "lentil soup", "peeli dal", "tadka dal"],
    category: "Indian Staple",
    servingSize: 150, // 1 bowl cooked dal
    servingUnit: "bowl",
    calories: 150,
    protein: 8.0,
    carbs: 24,
    fat: 3.5, // assuming typical tempering/tadka with ghee/oil
    fibre: 5.0,
    iron: 2.2,
    vitaminD: 0,
    calcium: 30,
    zinc: 1.2,
    magnesium: 50,
    b12: 0,
    vitaminC: 1.5
  },
  {
    name: "Rice (Cooked White)",
    aliases: ["rice", "chawal", "boiled rice", "cooked rice", "white rice"],
    category: "Indian Staple",
    servingSize: 150, // 1 medium bowl
    servingUnit: "bowl",
    calories: 195,
    protein: 3.8,
    carbs: 42,
    fat: 0.4,
    fibre: 0.8,
    iron: 0.4,
    vitaminD: 0,
    calcium: 5,
    zinc: 0.8,
    magnesium: 15,
    b12: 0,
    vitaminC: 0
  },
  {
    name: "Rice (Cooked Brown)",
    aliases: ["brown rice", "brown chawal"],
    category: "Indian Staple",
    servingSize: 150,
    servingUnit: "bowl",
    calories: 165,
    protein: 3.8,
    carbs: 35,
    fat: 1.4,
    fibre: 2.8,
    iron: 0.8,
    vitaminD: 0,
    calcium: 8,
    zinc: 1.0,
    magnesium: 60,
    b12: 0,
    vitaminC: 0
  },
  {
    name: "Paneer Sabzi (Cottage Cheese Curry)",
    aliases: ["paneer", "paneer sabzi", "paneer curry", "kadai paneer", "shahi paneer", "paneer bhurji", "matar paneer"],
    category: "Indian Staple",
    servingSize: 150, // 1 portion
    servingUnit: "bowl",
    calories: 260,
    protein: 12.0,
    carbs: 8.0,
    fat: 20.0,
    fibre: 1.5,
    iron: 1.2,
    vitaminD: 0.4,
    calcium: 250,
    zinc: 1.5,
    magnesium: 30,
    b12: 0.3,
    vitaminC: 4.0
  },
  {
    name: "Mix Veg Sabzi",
    aliases: ["mix veg", "sabzi", "sabji", "aloo matar", "gobi sabzi", "bhindi sabzi", "aloo gobi"],
    category: "Indian Staple",
    servingSize: 150,
    servingUnit: "bowl",
    calories: 120,
    protein: 2.5,
    carbs: 14.0,
    fat: 6.0,
    fibre: 3.5,
    iron: 1.8,
    vitaminD: 0,
    calcium: 45,
    zinc: 0.5,
    magnesium: 25,
    b12: 0,
    vitaminC: 15.0
  },
  {
    name: "Chicken Curry",
    aliases: ["chicken curry", "murgh curry", "chicken tikka masala", "chicken sabzi"],
    category: "Indian Staple",
    servingSize: 180, // 1 typical portion
    servingUnit: "bowl",
    calories: 290,
    protein: 24.0,
    carbs: 6.0,
    fat: 18.0,
    fibre: 1.0,
    iron: 2.0,
    vitaminD: 0.2,
    calcium: 35,
    zinc: 2.1,
    magnesium: 40,
    b12: 0.8,
    vitaminC: 3.0
  },
  {
    name: "Curd (Dahi)",
    aliases: ["curd", "dahi", "yogurt", "plain curd", "raita"],
    category: "Dairy",
    servingSize: 100, // 1 small bowl
    servingUnit: "g",
    calories: 60,
    protein: 3.5,
    carbs: 4.7,
    fat: 3.0,
    fibre: 0,
    iron: 0.1,
    vitaminD: 0.1,
    calcium: 120,
    zinc: 0.5,
    magnesium: 12,
    b12: 0.4,
    vitaminC: 0.5
  },
  {
    name: "Milk (Whole)",
    aliases: ["milk", "doodh", "dudh", "whole milk", "glass of milk"],
    category: "Dairy",
    servingSize: 250, // 1 glass
    servingUnit: "glass",
    calories: 150,
    protein: 8.0,
    carbs: 12.0,
    fat: 8.0,
    fibre: 0,
    iron: 0.1,
    vitaminD: 2.9, // fortified typically
    calcium: 300,
    zinc: 1.0,
    magnesium: 27,
    b12: 1.1,
    vitaminC: 1.0
  },
  {
    name: "Egg (Whole Boiled)",
    aliases: ["egg", "eggs", "anda", "ande", "boiled egg", "boiled eggs", "omelette", "omlet", "egg bhurji"],
    category: "Proteins",
    servingSize: 50, // 1 large egg is ~50g
    servingUnit: "piece",
    calories: 78,
    protein: 6.3,
    carbs: 0.6,
    fat: 5.3,
    fibre: 0,
    iron: 0.9,
    vitaminD: 1.1,
    calcium: 25,
    zinc: 0.6,
    magnesium: 6,
    b12: 0.6,
    vitaminC: 0
  },

  // --- BREAKFAST & SNACKS ---
  {
    name: "Oats (with Milk & Water)",
    aliases: ["oats", "oatmeal", "daliya", "porridge"],
    category: "Breakfast",
    servingSize: 200, // 1 cooked bowl
    servingUnit: "bowl",
    calories: 180,
    protein: 6.0,
    carbs: 28.0,
    fat: 4.0,
    fibre: 4.0,
    iron: 1.8,
    vitaminD: 0.8,
    calcium: 100,
    zinc: 1.1,
    magnesium: 55,
    b12: 0.3,
    vitaminC: 0
  },
  {
    name: "Poha",
    aliases: ["poha", "pohe", "chiwda"],
    category: "Breakfast",
    servingSize: 150, // 1 plate
    servingUnit: "plate",
    calories: 220,
    protein: 3.5,
    carbs: 38.0,
    fat: 6.0,
    fibre: 2.0,
    iron: 2.5,
    vitaminD: 0,
    calcium: 20,
    zinc: 0.7,
    magnesium: 30,
    b12: 0,
    vitaminC: 4.0
  },
  {
    name: "Idli",
    aliases: ["idli", "idlis"],
    category: "Breakfast",
    servingSize: 50, // 1 medium idli ~50g
    servingUnit: "piece",
    calories: 60,
    protein: 1.6,
    carbs: 12.0,
    fat: 0.2,
    fibre: 0.8,
    iron: 0.4,
    vitaminD: 0,
    calcium: 8,
    zinc: 0.3,
    magnesium: 12,
    b12: 0,
    vitaminC: 0
  },
  {
    name: "Dosa (Plain)",
    aliases: ["dosa", "dosas", "sada dosa"],
    category: "Breakfast",
    servingSize: 80, // 1 plain dosa
    servingUnit: "piece",
    calories: 135,
    protein: 3.0,
    carbs: 26.0,
    fat: 2.5,
    fibre: 1.2,
    iron: 0.8,
    vitaminD: 0,
    calcium: 12,
    zinc: 0.5,
    magnesium: 18,
    b12: 0,
    vitaminC: 0
  },
  {
    name: "Masala Dosa",
    aliases: ["masala dosa"],
    category: "Breakfast",
    servingSize: 150,
    servingUnit: "piece",
    calories: 290,
    protein: 4.8,
    carbs: 45.0,
    fat: 10.0,
    fibre: 3.0,
    iron: 1.8,
    vitaminD: 0,
    calcium: 25,
    zinc: 0.8,
    magnesium: 28,
    b12: 0,
    vitaminC: 6.0
  },
  {
    name: "Samosa",
    aliases: ["samosa", "samosas", "singara"],
    category: "Snack",
    servingSize: 75, // 1 medium samosa
    servingUnit: "piece",
    calories: 250,
    protein: 3.5,
    carbs: 32.0,
    fat: 12.0,
    fibre: 1.8,
    iron: 1.2,
    vitaminD: 0,
    calcium: 15,
    zinc: 0.4,
    magnesium: 15,
    b12: 0,
    vitaminC: 2.0
  },
  {
    name: "Chai (with Milk & Sugar)",
    aliases: ["chai", "tea", "cup of tea", "cup of chai", "milk tea"],
    category: "Beverage",
    servingSize: 150, // 1 typical teacup
    servingUnit: "cup",
    calories: 75,
    protein: 1.8,
    carbs: 10.0,
    fat: 2.2,
    fibre: 0,
    iron: 0.1,
    vitaminD: 0.1,
    calcium: 60,
    zinc: 0.2,
    magnesium: 8,
    b12: 0.2,
    vitaminC: 0.5
  },
  {
    name: "Coffee (with Milk & Sugar)",
    aliases: ["coffee", "kafi", "milk coffee", "cup of coffee"],
    category: "Beverage",
    servingSize: 150,
    servingUnit: "cup",
    calories: 80,
    protein: 1.8,
    carbs: 11.0,
    fat: 2.2,
    fibre: 0,
    iron: 0.1,
    vitaminD: 0.1,
    calcium: 60,
    zinc: 0.2,
    magnesium: 8,
    b12: 0.2,
    vitaminC: 0
  },

  // --- GLOBAL PROTEINS & WESTERN ---
  {
    name: "Chicken Breast (Cooked)",
    aliases: ["chicken breast", "chicken breasts", "grilled chicken", "boneless chicken"],
    category: "Proteins",
    servingSize: 100,
    servingUnit: "g",
    calories: 165,
    protein: 31.0,
    carbs: 0,
    fat: 3.6,
    fibre: 0,
    iron: 1.0,
    vitaminD: 0.1,
    calcium: 15,
    zinc: 1.0,
    magnesium: 29,
    b12: 0.3,
    vitaminC: 0
  },
  {
    name: "Whey Protein Shake",
    aliases: ["whey", "protein shake", "protein powder", "whey scoop", "scoop whey", "scoop protein"],
    category: "Proteins",
    servingSize: 30, // 1 scoop typically 30g powder
    servingUnit: "scoop",
    calories: 120,
    protein: 24.0,
    carbs: 3.0,
    fat: 1.5,
    fibre: 0,
    iron: 0.2,
    vitaminD: 0,
    calcium: 140,
    zinc: 0.1,
    magnesium: 25,
    b12: 0.2,
    vitaminC: 0
  },
  {
    name: "Salmon Fish (Cooked)",
    aliases: ["salmon", "fish", "machli", "machhli", "grilled fish"],
    category: "Proteins",
    servingSize: 100,
    servingUnit: "g",
    calories: 200,
    protein: 22.0,
    carbs: 0,
    fat: 12.0,
    fibre: 0,
    iron: 0.8,
    vitaminD: 12.0, // excellent source of Vit D!
    calcium: 12,
    zinc: 0.6,
    magnesium: 28,
    b12: 3.2, // high in B12
    vitaminC: 0
  },
  {
    name: "Tofu",
    aliases: ["tofu", "soya paneer"],
    category: "Proteins",
    servingSize: 100,
    servingUnit: "g",
    calories: 80,
    protein: 8.0,
    carbs: 1.9,
    fat: 4.8,
    fibre: 1.0,
    iron: 5.4, // high in iron
    vitaminD: 2.5, // often fortified
    calcium: 350, // calcium set tofu
    zinc: 0.8,
    magnesium: 30,
    b12: 0,
    vitaminC: 0.1
  },
  {
    name: "Peanut Butter",
    aliases: ["peanut butter", "mungfali butter"],
    category: "Fats/Nuts",
    servingSize: 16, // 1 tbsp is ~16g
    servingUnit: "tbsp",
    calories: 95,
    protein: 3.8,
    carbs: 3.0,
    fat: 8.0,
    fibre: 1.0,
    iron: 0.3,
    vitaminD: 0,
    calcium: 7,
    zinc: 0.4,
    magnesium: 25,
    b12: 0,
    vitaminC: 0
  },
  {
    name: "Almonds",
    aliases: ["almonds", "almond", "badam"],
    category: "Fats/Nuts",
    servingSize: 10, // ~10 pieces
    servingUnit: "piece",
    calories: 60,
    protein: 2.1,
    carbs: 2.2,
    fat: 5.0,
    fibre: 1.2,
    iron: 0.4,
    vitaminD: 0,
    calcium: 26,
    zinc: 0.3,
    magnesium: 27, // very high in Mg
    b12: 0,
    vitaminC: 0
  },

  // --- FRUITS & VEGGIES ---
  {
    name: "Banana",
    aliases: ["banana", "bananas", "kela", "kele"],
    category: "Fruits",
    servingSize: 110, // 1 medium banana ~110g
    servingUnit: "piece",
    calories: 100,
    protein: 1.3,
    carbs: 27.0,
    fat: 0.3,
    fibre: 3.0,
    iron: 0.3,
    vitaminD: 0,
    calcium: 6,
    zinc: 0.2,
    magnesium: 30,
    b12: 0,
    vitaminC: 10.0 // good Vit C
  },
  {
    name: "Apple",
    aliases: ["apple", "apples", "seb", "saib"],
    category: "Fruits",
    servingSize: 150, // 1 medium apple ~150g
    servingUnit: "piece",
    calories: 80,
    protein: 0.4,
    carbs: 21.0,
    fat: 0.2,
    fibre: 4.0,
    iron: 0.2,
    vitaminD: 0,
    calcium: 9,
    zinc: 0.1,
    magnesium: 8,
    b12: 0,
    vitaminC: 7.0
  },
  {
    name: "Orange",
    aliases: ["orange", "oranges", "santra", "narangi"],
    category: "Fruits",
    servingSize: 130, // 1 medium orange ~130g
    servingUnit: "piece",
    calories: 60,
    protein: 1.2,
    carbs: 15.0,
    fat: 0.2,
    fibre: 3.0,
    iron: 0.1,
    vitaminD: 0,
    calcium: 50,
    zinc: 0.1,
    magnesium: 13,
    b12: 0,
    vitaminC: 70.0 // Super high Vit C
  },
  {
    name: "Spinach (Cooked Palak)",
    aliases: ["spinach", "palak", "palak paneer", "cooked palak"],
    category: "Vegetables",
    servingSize: 100,
    servingUnit: "g",
    calories: 30,
    protein: 3.0,
    carbs: 4.0,
    fat: 0.4,
    fibre: 2.4,
    iron: 3.5, // High Iron
    vitaminD: 0,
    calcium: 136, // High Calcium
    zinc: 0.8,
    magnesium: 87, // High Magnesium
    b12: 0,
    vitaminC: 10.0
  },
  {
    name: "Broccoli (Cooked)",
    aliases: ["broccoli", "hari gobhi"],
    category: "Vegetables",
    servingSize: 100,
    servingUnit: "g",
    calories: 35,
    protein: 2.8,
    carbs: 7.0,
    fat: 0.4,
    fibre: 2.6,
    iron: 0.7,
    vitaminD: 0,
    calcium: 47,
    zinc: 0.4,
    magnesium: 21,
    b12: 0,
    vitaminC: 65.0 // High Vit C
  },
  {
    name: "Salad (Cucumber & Tomato)",
    aliases: ["salad", "kheera", "tamatar", "cucumber salad"],
    category: "Vegetables",
    servingSize: 150, // 1 bowl
    servingUnit: "bowl",
    calories: 30,
    protein: 1.0,
    carbs: 6.0,
    fat: 0.2,
    fibre: 2.0,
    iron: 0.5,
    vitaminD: 0,
    calcium: 20,
    zinc: 0.2,
    magnesium: 15,
    b12: 0,
    vitaminC: 15.0
  },

  // --- SPECIAL CASE: WATER ---
  {
    name: "Water",
    aliases: ["water", "paani", "pani", "glass water", "glass paani", "glass of water"],
    category: "Hydration",
    servingSize: 250, // 1 glass is 250ml
    servingUnit: "glass",
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fibre: 0,
    iron: 0,
    vitaminD: 0,
    calcium: 5, // mineral water calcium trace
    zinc: 0,
    magnesium: 2,
    b12: 0,
    vitaminC: 0
  }
];

// Helper to search food in database by query
function findFoodMatch(queryText) {
  const normalizedQuery = queryText.toLowerCase().trim();
  
  // Try exact matches first on aliases
  for (const food of FOOD_DATABASE) {
    if (food.aliases.includes(normalizedQuery) || food.name.toLowerCase() === normalizedQuery) {
      return food;
    }
  }

  // Try substring matches on aliases
  for (const food of FOOD_DATABASE) {
    for (const alias of food.aliases) {
      if (normalizedQuery.includes(alias) || alias.includes(normalizedQuery)) {
        return food;
      }
    }
  }

  // Fallback: try search name
  for (const food of FOOD_DATABASE) {
    if (normalizedQuery.includes(food.name.toLowerCase()) || food.name.toLowerCase().includes(normalizedQuery)) {
      return food;
    }
  }

  return null;
}
