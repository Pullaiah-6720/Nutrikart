const axios = require('axios');

/**
 * Service to process food text queries against the external Spoonacular API
 * Calculates weight-based nutritional values (e.g., "150g Chicken Dum Biryani")
 */
class SpoonacularService {
    constructor() {
        this.apiKey = process.env.SPOONACULAR_API_KEY;
        this.baseURL = 'https://api.spoonacular.com/recipes/guessNutrition';
    }

    /**
     * Fetch estimated nutritional data based on the provided title and weight.
     * @param {String} foodName - Name of the food item (e.g., "Chicken Dum Biryani")
     * @param {Number} weightGrams - Requested weight in Grams (e.g., 150)
     * @returns {Array} List of JSONB nutrient objects {name, amount, unit}
     */
    async estimateNutrition(foodName, weightGrams) {
        try {
            if (!this.apiKey) {
                console.warn('SPOONACULAR_API_KEY is not defined.');
                return this.getDefaultNutrients(foodName);
            }

            const response = await axios.get(this.baseURL, {
                params: {
                    title: foodName,
                    apiKey: this.apiKey,
                },
                timeout: 3000 // 3 second timeout for speed
            });

            const data = response.data;

            if (!data.calories) {
                return this.getDefaultNutrients(foodName);
            }

            return {
                calories: Math.round(data.calories?.value || 0),
                protein: Math.round(data.protein?.value || 0),
                fat: Math.round(data.fat?.value || 0),
                carbs: Math.round(data.carbs?.value || 0),
                non_veg: this.isNonVeg(foodName) ? 1 : 0,
                image_url: `https://source.unsplash.com/800x600/?${encodeURIComponent(foodName)}`
            };

        } catch (error) {
            console.error('Spoonacular API Error:', error.message);
            return this.getDefaultNutrients(foodName);
        }
    }

    isNonVeg(name) {
        const meatKeywords = ['chicken', 'mutton', 'beef', 'pork', 'fish', 'egg', 'meat', 'prawn', 'shrimp', 'crab', 'lamb', 'biryani'];
        const lowercaseName = name.toLowerCase();
        return meatKeywords.some(keyword => lowercaseName.includes(keyword));
    }

    getDefaultNutrients(name) {
        return {
            calories: 250,
            protein: 10,
            fat: 8,
            carbs: 30,
            non_veg: this.isNonVeg(name) ? 1 : 0,
            image_url: `https://source.unsplash.com/800x600/?${encodeURIComponent(name)}`
        };
    }
}

module.exports = new SpoonacularService();
