import fs from 'fs';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
    console.log("Fetching restaurants...");
    const { data: restaurants, error } = await supabase.from('restaurants').select('id, name');
    
    if (error) {
        console.error("Error fetching restaurants:", error);
        return;
    }
    
    if (!restaurants || restaurants.length === 0) {
        console.error("No restaurants found in database!");
        return;
    }
    
    console.log(`Found ${restaurants.length} restaurants.`);

    // Read and parse CSV
    const csvPath = 'd:\\Nutrikart\\item details.csv';
    const csvContent = fs.readFileSync(csvPath, 'utf-8');
    const lines = csvContent.split(/\r?\n/).filter(line => line.trim() !== '');
    
    // Header: restaurant_id,restaurant_name,location,item_id,name,single(price),full(price),Food_ittem image,type,non_veg,weight
    const itemsMap = new Map();
    // We want to deduplicate items from the CSV, using item_id as the unique key.
    
    for (let i = 1; i < lines.length; i++) {
        // Simple comma split is fine if there are no quoted commas. Based on look, there are none.
        const parts = lines[i].split(',');
        if (parts.length < 11) continue;
        
        const item_id = parts[3].trim();
        const name = parts[4].trim();
        const single_price = parseFloat(parts[5].trim());
        const image = parts[7].trim();
        const type = parts[8].trim(); // Biryani, Starter, Tiffin, Beverage, Pizza, Dessert, etc.
        const non_veg = parts[9].trim(); // Yes/No
        const weight = parts[10].trim();
        
        // Generalize categories for "South Indian" -> Tiffin
        let category = type;
        if (['Tiffin'].includes(type)) category = 'South Indian';
        if (['Beverage'].includes(type)) category = 'Drinks';
        if (['Dessert', 'Sweet'].includes(type)) category = 'Desserts';
        if (['Starter', 'Snack'].includes(type)) category = 'Starters';
        if (['Biryani'].includes(type)) category = 'Biryani';
        if (['Pizza'].includes(type)) category = 'Pizza';
        if (['Main Course', 'Curry'].includes(type)) category = 'Main Course';
        
        if (!itemsMap.has(item_id)) {
            itemsMap.set(item_id, {
                item_id, name, single_price, image, category, original_type: type, non_veg, weight
            });
        }
    }
    
    const uniqueItems = Array.from(itemsMap.values());
    console.log(`Read ${uniqueItems.length} unique food items from CSV.`);
    
    // Group by category
    const itemsByCategory = {};
    for (const item of uniqueItems) {
        if (!itemsByCategory[item.category]) itemsByCategory[item.category] = [];
        itemsByCategory[item.category].push(item);
    }
    
    const categories = Object.keys(itemsByCategory);
    console.log(`Available categories: ${categories.join(', ')}`);
    
    const finalDataset = [];
    
    function shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }

    for (const restaurant of restaurants) {
        // Random count between 25 and 35
        const targetCount = Math.floor(Math.random() * 11) + 25; 
        
        const selectedItems = new Set();
        const itemsList = [];
        
        // 1. Ensure a diverse menu: pick at least 2 items from each requested category if available
        const requiredCategories = ['Biryani', 'Starters', 'South Indian', 'Desserts', 'Drinks', 'Pizza'];
        
        for (const reqCat of requiredCategories) {
            if (itemsByCategory[reqCat]) {
                const shuffledCat = shuffleArray([...itemsByCategory[reqCat]]);
                // pick 2 or 3 items from each required category
                const pickCount = Math.min(3, shuffledCat.length);
                for (let i = 0; i < pickCount; i++) {
                    const item = shuffledCat[i];
                    if (!selectedItems.has(item.item_id)) {
                        selectedItems.add(item.item_id);
                        itemsList.push(item);
                    }
                }
            }
        }
        
        // 2. Fill the rest randomly from all items until targetCount
        const allShuffled = shuffleArray([...uniqueItems]);
        for (const item of allShuffled) {
            if (itemsList.length >= targetCount) break;
            if (!selectedItems.has(item.item_id)) {
                selectedItems.add(item.item_id);
                itemsList.push(item);
            }
        }
        
        // Calculate prices and map
        for (const item of itemsList) {
            const singlePrice = item.single_price;
            // 1.8x and round to nearest 10 for realistic pricing
            const fullPriceRaw = singlePrice * 1.8;
            const fullPrice = Math.round(fullPriceRaw / 10) * 10; 
            
            finalDataset.push({
                restaurant_id: restaurant.id,
                item_id: item.item_id,
                name: item.name,
                single_price: singlePrice,
                full_price: fullPrice,
                food_item_image: item.image,
                type: item.original_type,
                non_veg: item.non_veg,
                weight: item.weight
            });
        }
    }
    
    // Write Output CSV
    const outCsvPath = 'd:\\Nutrikart\\mapped_food_dataset.csv';
    const header = ['restaurant_id', 'item_id', 'name', 'single_price', 'full_price', 'food_item_image', 'type', 'non_veg', 'weight'];
    
    let outCsvContent = header.join(',') + '\n';
    for (const row of finalDataset) {
        // Enclose in quotes just in case, though we controlled the generation
        const rowStrings = header.map(col => `"${row[col]}"`);
        outCsvContent += rowStrings.join(',') + '\n';
    }
    
    fs.writeFileSync(outCsvPath, outCsvContent, 'utf-8');
    console.log(`Generated ${finalDataset.length} rows and saved to ${outCsvPath}`);
}

main().catch(console.error);
