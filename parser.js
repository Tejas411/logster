// Logster Natural Language Food Parser

const HINGLISH_NUMBERS = {
  "adha": 0.5,
  "aadha": 0.5,
  "half": 0.5,
  "ek": 1,
  "one": 1,
  "do": 2,
  "two": 2,
  "teen": 3,
  "three": 3,
  "char": 4,
  "chaar": 4,
  "four": 4,
  "paanch": 5,
  "panch": 5,
  "five": 5,
  "chhe": 6,
  "che": 6,
  "six": 6,
  "saat": 7,
  "seven": 7,
  "aath": 8,
  "eight": 8,
  "nau": 9,
  "no": 9,
  "nine": 9,
  "das": 10,
  "dass": 10,
  "ten": 10
};

// Parse a raw string input into a structured food/water entry
function parseFoodInput(rawInput) {
  if (!rawInput || typeof rawInput !== "string") {
    return { success: false, error: "Input is empty" };
  }

  let text = rawInput.toLowerCase().trim();
  
  // Replace Hinglish numbers with numeric digits where applicable, or keep them for matching
  // Let's create an ordered array of words to check so we don't do partial word replaces
  const words = text.split(/\s+/);
  let quantity = null;
  let unit = null;

  // Let's check if there are numbers written as words at the beginning or near nouns
  for (let i = 0; i < words.length; i++) {
    const word = words[i].replace(/[^a-z0-9]/g, ""); // remove punctuation
    if (HINGLISH_NUMBERS[word] !== undefined) {
      quantity = HINGLISH_NUMBERS[word];
      words[i] = quantity.toString(); // replace in array
    }
  }

  text = words.join(" ");

  // Extract explicit numeric values (e.g. "2.5", "100", "1")
  // Regex to look for a number optionally followed by g, gram, grams, ml, cup, bowl, plate, glass, piece, scoop, tbsp
  const qtyRegex = /(\d+(?:\.\d+)?)\s*(grams|gram|g|ml|cups|cup|bowls|bowl|plates|plate|glasses|glass|pieces|piece|scoops|scoop|tbsp|spoon)?\b/;
  const match = text.match(qtyRegex);

  if (match) {
    quantity = parseFloat(match[1]);
    if (match[2]) {
      // Map matched unit pluralities to singulars
      const u = match[2].toLowerCase();
      if (u.startsWith("gram") || u === "g") unit = "g";
      else if (u.startsWith("ml")) unit = "ml";
      else if (u.startsWith("cup")) unit = "cup";
      else if (u.startsWith("bowl")) unit = "bowl";
      else if (u.startsWith("plate")) unit = "plate";
      else if (u.startsWith("glass")) unit = "glass";
      else if (u.startsWith("piece")) unit = "piece";
      else if (u.startsWith("scoop")) unit = "scoop";
      else if (u.startsWith("tbsp") || u.startsWith("spoon")) unit = "tbsp";
    }
  }

  // Remove the quantity and unit from the text to isolate the food name
  let cleanFoodText = text;
  if (match) {
    cleanFoodText = text.replace(match[0], "").trim();
  }

  // Clean common connecting Hinglish words like "of", "aur", "and", "ek", "do", "cooked"
  const stopwords = ["of", "aur", "and", "cooked", "boiled", "fried", "bowl", "glass", "cup", "plate", "piece", "scoop", "tbsp"];
  let foodWords = cleanFoodText.split(/\s+/).filter(w => !stopwords.includes(w));
  cleanFoodText = foodWords.join(" ").trim();

  // Find matching food in our database
  let matchedFood = findFoodMatch(cleanFoodText);

  // If no match yet, let's search word by word
  if (!matchedFood && foodWords.length > 0) {
    for (const w of foodWords) {
      if (w.length > 2) {
        matchedFood = findFoodMatch(w);
        if (matchedFood) break;
      }
    }
  }

  if (!matchedFood) {
    return {
      success: false,
      error: `Could not match "${cleanFoodText}" with any food in the database.`
    };
  }

  // Default quantity if not specified is 1 serving
  if (quantity === null || quantity <= 0) {
    quantity = 1;
  }

  // If user specified unit "g" or "ml"
  let scale = 1;
  let displayQty = "";

  if (unit === "g" || unit === "ml") {
    // If the database item also uses "g" as default (like Curd, Spinach, Salmon)
    if (matchedFood.servingUnit === "g") {
      scale = quantity / matchedFood.servingSize;
    } else {
      // Scale by gram weight compared to the standard serving weight
      scale = quantity / matchedFood.servingSize;
    }
    displayQty = `${quantity}g`;
  } else {
    // Treat as multiples of the serving unit (e.g. 2 Roti = 2 * serving nutrients)
    scale = quantity;
    const unitName = quantity === 1 ? matchedFood.servingUnit : matchedFood.servingUnit + "s";
    displayQty = `${quantity} ${unitName}`;
  }

  // Calculate scaled nutrients
  const result = {
    id: Date.now() + Math.random().toString(36).substr(2, 5),
    timestamp: new Date().toISOString(),
    rawText: rawInput,
    foodName: matchedFood.name,
    category: matchedFood.category,
    quantity: quantity,
    unit: unit || matchedFood.servingUnit,
    displayQty: displayQty,
    calories: Math.round(matchedFood.calories * scale),
    protein: parseFloat((matchedFood.protein * scale).toFixed(1)),
    carbs: parseFloat((matchedFood.carbs * scale).toFixed(1)),
    fat: parseFloat((matchedFood.fat * scale).toFixed(1)),
    fibre: parseFloat((matchedFood.fibre * scale).toFixed(1)),
    iron: parseFloat((matchedFood.iron * scale).toFixed(2)),
    vitaminD: parseFloat((matchedFood.vitaminD * scale).toFixed(2)),
    calcium: Math.round(matchedFood.calcium * scale),
    zinc: parseFloat((matchedFood.zinc * scale).toFixed(2)),
    magnesium: Math.round(matchedFood.magnesium * scale),
    b12: parseFloat((matchedFood.b12 * scale).toFixed(2)),
    vitaminC: parseFloat((matchedFood.vitaminC * scale).toFixed(1))
  };

  return {
    success: true,
    data: result
  };
}
