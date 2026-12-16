export type IllustrationCategory =
  | 'food-drinks'
  | 'animals'
  | 'household'
  | 'transportation'
  | 'clothing'
  | 'family'
  | 'numbers-money'
  | 'activities';

export interface IllustrationAsset {
  id: string;
  category: IllustrationCategory;
  title: string;
  altText: string;
  /** Primary warm background tint matching LearnMalayLah cream/green/gold palette */
  bgTint: string;
  accentColor: string;
  status: 'vector-original' | 'ai-generated';
  /** Target WebP path for future Google Colab NVIDIA GPU bulk generation */
  targetAssetPath: string;
  /** Ready-to-use art-direction prompt matching Rimau's warm Malaysian storybook style */
  colabPrompt: string;
  license: 'original-learnmalaylah';
}

const STYLE_SUFFIX =
  'warm friendly Malaysian storybook illustration style matching Rimau tiger mascot, clean flat-vector gouache texture, soft cream background, jungle green and warm gold accents, centered single icon, no text, high clarity for mobile language cards';

function makeAsset(
  id: string,
  category: IllustrationCategory,
  title: string,
  altText: string,
  bgTint: string,
  accentColor: string,
  subjectPrompt: string,
): IllustrationAsset {
  return {
    id,
    category,
    title,
    altText,
    bgTint,
    accentColor,
    status: 'vector-original',
    targetAssetPath: `/illustrations/${category}/${id}.webp`,
    colabPrompt: `${subjectPrompt}, ${STYLE_SUFFIX}`,
    license: 'original-learnmalaylah',
  };
}

export const ILLUSTRATION_CATALOG: Record<string, IllustrationAsset> = {
  // Food & Drinks
  'nasi-lemak': makeAsset(
    'nasi-lemak',
    'food-drinks',
    'Nasi Lemak',
    'A plate of Malaysian nasi lemak wrapped on a banana leaf with rice, sambal, egg, and cucumber',
    '#E8F5EE',
    '#0F6B4F',
    'Malaysian nasi lemak served on a green banana leaf with fragrant rice, red sambal, sliced egg, peanuts, and cucumber',
  ),
  'roti-canai': makeAsset(
    'roti-canai',
    'food-drinks',
    'Roti Canai',
    'Golden flaky Malaysian roti canai served beside a small bowl of dhal curry',
    '#FEF3DC',
    '#C77D1A',
    'Golden flaky Malaysian roti canai flatbread on a plate with a small stainless bowl of warm dhal curry',
  ),
  'teh-tarik': makeAsset(
    'teh-tarik',
    'food-drinks',
    'Teh Tarik',
    'A frothy glass of Malaysian pulled milk tea (teh tarik)',
    '#FCECD8',
    '#B45309',
    'Frothy warm Malaysian teh tarik milk tea in a classic kopitiam glass with creamy foam bubbles on top',
  ),
  'kopi-o': makeAsset(
    'kopi-o',
    'food-drinks',
    'Kopi O',
    'A traditional ceramic cup and saucer of hot Malaysian black coffee (kopi O)',
    '#EFE8DF',
    '#5C3D2E',
    'Traditional Malaysian kopitiam ceramic cup and saucer with steaming dark kopi O black coffee',
  ),
  'water-glass': makeAsset(
    'water-glass',
    'food-drinks',
    'Drinking Water',
    'A clear refreshing glass of cool drinking water with a water droplet',
    '#E3F3FA',
    '#0284C7',
    'Clear refreshing glass of cool drinking water with gentle shine highlights',
  ),
  'chicken-dish': makeAsset(
    'chicken-dish',
    'food-drinks',
    'Fried Chicken (Ayam)',
    'A warm plate with spiced Malaysian fried chicken',
    '#FDEBD7',
    '#C2591A',
    'Crispy golden Malaysian spiced fried chicken drumstick on a simple plate',
  ),
  'fruit-mango': makeAsset(
    'fruit-mango',
    'food-drinks',
    'Tropical Fruit (Buah)',
    'Fresh ripe golden mango and sliced tropical fruit',
    '#FEF5D6',
    '#D97706',
    'Fresh ripe golden tropical mango with a small green leaf',
  ),
  'mamak-stall': makeAsset(
    'mamak-stall',
    'food-drinks',
    'Mamak Restaurant',
    'A welcoming Malaysian mamak eatery awning with warm lights and table',
    '#E7F4EC',
    '#0F6B4F',
    'Cozy welcoming Malaysian neighbourhood mamak restaurant storefront with green awning and warm evening lantern',
  ),

  // Animals
  'malayan-cat': makeAsset(
    'malayan-cat',
    'animals',
    'Cat (Kucing)',
    'A friendly orange tabby neighbourhood cat sitting happily',
    '#FEF0DB',
    '#D97706',
    'Friendly cute Malaysian neighbourhood ginger tabby cat sitting politely with bright eyes',
  ),
  'fish-ikan': makeAsset(
    'fish-ikan',
    'animals',
    'Fish (Ikan)',
    'A bright teal tropical fish swimming gently',
    '#E2F4F8',
    '#0E7490',
    'Friendly stylized bright teal and gold fish swimming gently',
  ),
  'bird-burung': makeAsset(
    'bird-burung',
    'animals',
    'Bird (Burung)',
    'A cheerful tropical songbird perched on a green twig',
    '#E6F5EC',
    '#15803D',
    'Cheerful small Malaysian tropical songbird perched on a leafy green branch',
  ),

  // Household Objects
  'house-rumah': makeAsset(
    'house-rumah',
    'household',
    'House (Rumah)',
    'A cozy Malaysian home with a pitched terracotta roof and warm doorway',
    '#FBECE4',
    '#B45309',
    'Cozy Malaysian home with pitched warm terracotta roof, green garden bush, and welcoming doorway',
  ),
  'key-kunci': makeAsset(
    'key-kunci',
    'household',
    'Key (Kunci)',
    'A gleaming brass house key on a simple green keychain',
    '#FDF4D7',
    '#B4830B',
    'Simple gleaming golden brass house key with a small green tag',
  ),
  'phone-telefon': makeAsset(
    'phone-telefon',
    'household',
    'Phone (Telefon)',
    'A modern smartphone displaying a friendly chat bubble',
    '#E8F2F9',
    '#0F6B4F',
    'Modern rounded smartphone displaying a friendly green chat bubble',
  ),
  'book-buku': makeAsset(
    'book-buku',
    'household',
    'Book (Buku)',
    'An open study notebook and hardcover green book',
    '#E6F4EE',
    '#0F6B4F',
    'Neat green hardcover study book with golden bookmark ribbon',
  ),
  'clock-jam': makeAsset(
    'clock-jam',
    'household',
    'Clock (Jam)',
    'A clean round analog wall clock showing morning time',
    '#F3F0FA',
    '#4F46E5',
    'Clean round cream and green wall clock showing 8:00 morning time',
  ),

  // Transportation
  'car-kereta': makeAsset(
    'car-kereta',
    'transportation',
    'Car (Kereta)',
    'A compact friendly jungle-green sedan car',
    '#E5F4EE',
    '#0F6B4F',
    'Compact friendly jungle-green Malaysian hatchback car in side view',
  ),
  'bus-bas': makeAsset(
    'bus-bas',
    'transportation',
    'Bus (Bas)',
    'A bright city passenger bus',
    '#E4F1FB',
    '#1D4ED8',
    'Clean modern Malaysian city rapid bus with warm gold stripe',
  ),
  'train-lrt': makeAsset(
    'train-lrt',
    'transportation',
    'LRT / MRT Train',
    'A sleek elevated urban LRT train on a track',
    '#E7F3F7',
    '#0F6B4F',
    'Modern sleek Kuala Lumpur elevated LRT metro train gliding cleanly',
  ),
  'airplane-kapal': makeAsset(
    'airplane-kapal',
    'transportation',
    'Airplane (Kapal Terbang)',
    'A passenger airplane taking off into a sunny sky',
    '#E5F2FC',
    '#0369A1',
    'Friendly passenger airplane angled upward in a clear sky with soft cloud',
  ),
  'ticket-tiket': makeAsset(
    'ticket-tiket',
    'transportation',
    'Ticket (Tiket)',
    'A golden transit ticket stub with star perforation',
    '#FEF4D8',
    '#C77D1A',
    'Clean golden transit ticket stub with green icon accent',
  ),
  'compass-map': makeAsset(
    'compass-map',
    'transportation',
    'Directions & Map',
    'A folded street map with a bright green location pin and directional arrow',
    '#E8F5EE',
    '#0F6B4F',
    'Folded illustrated Malaysian city map with a bright green location pin',
  ),

  // Clothing
  'shirt-baju': makeAsset(
    'shirt-baju',
    'clothing',
    'Shirt (Baju)',
    'A neat collared shirt with a subtle green batik motif',
    '#E7F5EE',
    '#0F6B4F',
    'Neat casual Malaysian shirt in jungle green with subtle golden batik border',
  ),
  'shoes-kasut': makeAsset(
    'shoes-kasut',
    'clothing',
    'Shoes (Kasut)',
    'A clean pair of comfortable everyday walking sneakers',
    '#FCEEE4',
    '#C2410C',
    'Clean comfortable pair of everyday sneakers in cream and terracotta',
  ),
  'bag-beg': makeAsset(
    'bag-beg',
    'clothing',
    'Bag (Beg)',
    'A tidy everyday tote bag with warm leather handles',
    '#FBF0DE',
    '#9A5B13',
    'Friendly everyday woven tote bag with warm handles',
  ),

  // Family & People
  'family-keluarga': makeAsset(
    'family-keluarga',
    'family',
    'Family (Keluarga)',
    'A warm Malaysian family of four smiling together',
    '#FEF2E2',
    '#0F6B4F',
    'Warm smiling Malaysian family of parents and two children standing together',
  ),
  'mother-ibu': makeAsset(
    'mother-ibu',
    'family',
    'Mother (Ibu / Mak)',
    'A smiling Malaysian mother wearing a soft green headscarf',
    '#E9F5EE',
    '#0F6B4F',
    'Friendly smiling Malaysian mother portrait wearing a soft pastel green headscarf',
  ),
  'father-ayah': makeAsset(
    'father-ayah',
    'family',
    'Father (Bapa / Ayah)',
    'A smiling Malaysian father in a neat collared batik shirt',
    '#EDF2FA',
    '#1E40AF',
    'Friendly smiling Malaysian father portrait in a warm collared shirt',
  ),
  'friends-kawan': makeAsset(
    'friends-kawan',
    'family',
    'Friends (Kawan)',
    'Two cheerful friends waving hello together',
    '#FEF4DC',
    '#D97706',
    'Two cheerful young Malaysian friends waving warmly together',
  ),
  'greeting-wave': makeAsset(
    'greeting-wave',
    'family',
    'Warm Greeting',
    'A friendly waving hand with sparkles',
    '#E8F5EE',
    '#0F6B4F',
    'Friendly waving hand surrounded by small golden welcome sparkles',
  ),

  // Numbers & Money
  'ringgit-note': makeAsset(
    'ringgit-note',
    'numbers-money',
    'Malaysian Ringgit (RM)',
    'Crisp Malaysian Ringgit banknotes labeled RM',
    '#E6F4EC',
    '#0F6B4F',
    'Clean stylized Malaysian Ringgit banknotes with hibiscus flower motif',
  ),
  'price-tag': makeAsset(
    'price-tag',
    'numbers-money',
    'Price Tag (Harga)',
    'A golden shop price tag marked RM',
    '#FEF3D9',
    '#B45309',
    'Warm golden shop price tag on a green string showing RM symbol',
  ),
  'numbers-123': makeAsset(
    'numbers-123',
    'numbers-money',
    'Numbers (Nombor)',
    'Colorful counting blocks showing 1, 2, and 3',
    '#EAF3FB',
    '#0F6B4F',
    'Three rounded wooden counting blocks showing 1, 2, 3 in green and gold',
  ),

  // Everyday Activities
  'sun-morning': makeAsset(
    'sun-morning',
    'activities',
    'Morning Sun (Pagi)',
    'A bright golden sun rising over soft green hills',
    '#FEF5D9',
    '#D97706',
    'Bright cheerful golden morning sun rising over gentle green Malaysian hills',
  ),
  'moon-night': makeAsset(
    'moon-night',
    'activities',
    'Evening Moon (Malam)',
    'A calm crescent moon and twinkling stars in a deep teal sky',
    '#E8EDF8',
    '#312E81',
    'Peaceful golden crescent moon and twinkling stars against a deep indigo-green night circle',
  ),
  'shopping-bag': makeAsset(
    'shopping-bag',
    'activities',
    'Shopping (Membeli-belah)',
    'A cheerful paper shopping bag from a local market',
    '#FCECE7',
    '#BE123C',
    'Cheerful Malaysian market shopping bag with fresh groceries peeking out',
  ),
  'speech-bubble': makeAsset(
    'speech-bubble',
    'activities',
    'Conversation (Perbualan)',
    'Two friendly overlapping speech bubbles in green and gold',
    '#E7F5EE',
    '#0F6B4F',
    'Two overlapping rounded speech bubbles in jungle green and warm gold',
  ),
  'question-mark': makeAsset(
    'question-mark',
    'activities',
    'Question (Soalan)',
    'A friendly golden question bubble',
    '#FEF4D8',
    '#B45309',
    'Friendly rounded golden question mark badge with green accent sparkle',
  ),
  'restroom-sign': makeAsset(
    'restroom-sign',
    'activities',
    'Restroom (Tandas)',
    'A clear universal restroom direction sign',
    '#E8F2F9',
    '#0369A1',
    'Clean friendly teal restroom wayfinding sign icon',
  ),
};

export const ILLUSTRATION_LIST: IllustrationAsset[] = Object.values(ILLUSTRATION_CATALOG);

export function getIllustrationAsset(id?: string): IllustrationAsset | undefined {
  if (!id) return undefined;
  return ILLUSTRATION_CATALOG[id];
}
