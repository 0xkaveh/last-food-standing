export type Region =
  | "Middle East"
  | "Africa"
  | "Europe"
  | "South Asia"
  | "East Asia"
  | "Southeast Asia"
  | "Americas"
  | "Oceania"
  | "Caucasus & Central Asia"
  | "Drinks";

export type Origin = { code: string; name: string };

export type FoodSeed = {
  id: string;
  name: string;
  emoji: string;
  region: Region;
  origins: Origin[];
  tagline: string;
  contested: boolean;
};

export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function o(code: string, name: string): Origin {
  return { code, name };
}

const turkey = o("TR", "Türkiye");
const greece = o("GR", "Greece");
const lebanon = o("LB", "Lebanon");
const syria = o("SY", "Syria");
const palestine = o("PS", "Palestine");
const israel = o("IL", "Israel");
const egypt = o("EG", "Egypt");
const iraq = o("IQ", "Iraq");
const iran = o("IR", "Iran");
const jordan = o("JO", "Jordan");
const armenia = o("AM", "Armenia");
const azerbaijan = o("AZ", "Azerbaijan");
const georgia = o("GE", "Georgia");
const afghanistan = o("AF", "Afghanistan");
const uzbekistan = o("UZ", "Uzbekistan");
const kyrgyzstan = o("KG", "Kyrgyzstan");
const tunisia = o("TN", "Tunisia");
const libya = o("LY", "Libya");
const morocco = o("MA", "Morocco");
const algeria = o("DZ", "Algeria");
const sudan = o("SD", "Sudan");
const nigeria = o("NG", "Nigeria");
const ghana = o("GH", "Ghana");
const senegal = o("SN", "Senegal");
const ivory = o("CI", "Côte d'Ivoire");
const ethiopia = o("ET", "Ethiopia");
const eritrea = o("ER", "Eritrea");
const kenya = o("KE", "Kenya");
const tanzania = o("TZ", "Tanzania");
const southAfrica = o("ZA", "South Africa");
const mozambique = o("MZ", "Mozambique");
const italy = o("IT", "Italy");
const unitedStates = o("US", "United States");
const france = o("FR", "France");
const austria = o("AT", "Austria");
const spain = o("ES", "Spain");
const portugal = o("PT", "Portugal");
const england = o("GB-ENG", "England");
const scotland = o("GB-SCT", "Scotland");
const wales = o("GB-WLS", "Wales");
const ireland = o("IE", "Ireland");
const germany = o("DE", "Germany");
const belgium = o("BE", "Belgium");
const switzerland = o("CH", "Switzerland");
const poland = o("PL", "Poland");
const hungary = o("HU", "Hungary");
const ukraine = o("UA", "Ukraine");
const russia = o("RU", "Russia");
const sweden = o("SE", "Sweden");
const denmark = o("DK", "Denmark");
const india = o("IN", "India");
const pakistan = o("PK", "Pakistan");
const sriLanka = o("LK", "Sri Lanka");
const nepal = o("NP", "Nepal");
const china = o("CN", "China");
const japan = o("JP", "Japan");
const korea = o("KR", "South Korea");
const taiwan = o("TW", "Taiwan");
const hongKong = o("HK", "Hong Kong");
const vietnam = o("VN", "Vietnam");
const thailand = o("TH", "Thailand");
const malaysia = o("MY", "Malaysia");
const singapore = o("SG", "Singapore");
const indonesia = o("ID", "Indonesia");
const philippines = o("PH", "Philippines");
const mexico = o("MX", "Mexico");
const canada = o("CA", "Canada");
const brazil = o("BR", "Brazil");
const argentina = o("AR", "Argentina");
const chile = o("CL", "Chile");
const colombia = o("CO", "Colombia");
const peru = o("PE", "Peru");
const venezuela = o("VE", "Venezuela");
const costaRica = o("CR", "Costa Rica");
const nicaragua = o("NI", "Nicaragua");
const elSalvador = o("SV", "El Salvador");
const cuba = o("CU", "Cuba");
const jamaica = o("JM", "Jamaica");
const australia = o("AU", "Australia");
const newZealand = o("NZ", "New Zealand");
const uruguay = o("UY", "Uruguay");

function dish(
  name: string,
  emoji: string,
  region: Region,
  origins: Origin[],
  tagline: string,
): FoodSeed {
  return {
    id: slugify(name),
    name,
    emoji,
    region,
    origins,
    tagline,
    contested: origins.length > 1,
  };
}

export const FOODS: FoodSeed[] = [
  dish("Baklava", "🍯", "Middle East", [greece, turkey, lebanon, syria], "Phyllo, nuts, and a diplomatic incident."),
  dish("Dolma", "🫒", "Middle East", [turkey, greece, armenia, azerbaijan], "Stuffed leaves. Several grandmothers are already typing."),
  dish("Hummus", "🫘", "Middle East", [lebanon, palestine, israel, syria], "Chickpeas did not ask for this."),
  dish("Falafel", "🧆", "Middle East", [egypt, lebanon, palestine, israel], "Crispy, green, and claimed around the Mediterranean."),
  dish("Kebab", "🥙", "Middle East", [turkey, iran, lebanon, iraq], "Fire, meat, and at least four national anthems."),
  dish("Shawarma", "🌯", "Middle East", [lebanon, turkey, syria], "The spit turns. The comments turn faster."),
  dish("Tahdig", "🍚", "Middle East", [iran], "The scorched rice at the bottom is the prize."),
  dish("Ghormeh Sabzi", "🌿", "Middle East", [iran], "Herbs, beans, and the smell of a Persian kitchen."),
  dish("Fesenjan", "🍗", "Middle East", [iran], "Pomegranate, walnut, and a very serious stew."),
  dish("Zereshk Polo", "🍚", "Middle East", [iran], "Saffron rice with barberries. Bright, tart, defended."),
  dish("Kabab Koobideh", "🍢", "Middle East", [iran], "Minced, grilled, and not up for a dry take."),
  dish("Mansaf", "🍚", "Middle East", [jordan], "Lamb, yogurt, and a feast that takes a village."),
  dish("Tabbouleh", "🥗", "Middle East", [lebanon], "Mostly parsley. That is the point, and the hill."),
  dish("Baba Ganoush", "🍆", "Middle East", [lebanon, syria], "Smoke, eggplant, and a spoon that will not apologize."),
  dish("Kibbeh", "🍖", "Middle East", [lebanon, syria], "Bulgur, meat, and a shape people argue about."),
  dish("Muhammara", "🌶️", "Middle East", [syria], "Walnut and pepper paste. Sweet heat, Aleppo style."),
  dish("Musakhan", "🍞", "Middle East", [palestine], "Sumac chicken on bread. A whole table leans in."),
  dish("Masgouf", "🐟", "Middle East", [iraq], "River fish, open fire, Baghdad on a plate."),
  dish("Kunefe", "🧀", "Middle East", [turkey, palestine, syria], "Cheese, syrup, and three claims before dessert."),
  dish("Lahmacun", "🫓", "Middle East", [turkey, armenia, syria], "Thin, spicy, and not a pizza. Don't start. Or do."),
  dish("Doner Kebab", "🥙", "Middle East", [turkey, germany], "Berlin serves it late. Türkiye claims the spit."),
  dish("Shakshuka", "🍳", "Middle East", [tunisia, israel, palestine, libya], "Eggs in sauce. North Africa started the pan."),
  dish("Kofta", "🍖", "Middle East", [turkey, lebanon, egypt], "Spiced meat, many flags, one grill."),
  dish("Ful Medames", "🫘", "Middle East", [egypt, sudan], "Slow beans for breakfast. Ancient and still winning."),
  dish("Koshari", "🍝", "Middle East", [egypt], "Pasta, lentils, rice, fried onions. Cairo in a bowl."),
  dish("Molokhia", "🌿", "Middle East", [egypt], "Green, silky, and strangely beloved."),

  dish("Jollof Rice", "🍚", "Africa", [nigeria, ghana, senegal], "Tomato rice. Choose your champion wisely."),
  dish("Egusi Soup", "🍲", "Africa", [nigeria], "Melon seeds, greens, and a stew that means business."),
  dish("Suya", "🍢", "Africa", [nigeria], "Spiced grilled meat. The night market special."),
  dish("Puff Puff", "🍩", "Africa", [nigeria], "Sweet fried dough. Dangerous near a hungry crowd."),
  dish("Fufu", "🥣", "Africa", [ghana, nigeria, ivory], "Pounded, shared, and absolutely argued over."),
  dish("Waakye", "🍚", "Africa", [ghana], "Rice and beans with a Sunday reputation."),
  dish("Shito", "🌶️", "Africa", [ghana], "Black pepper sauce. A little goes a long way, supposedly."),
  dish("Thieboudienne", "🐟", "Africa", [senegal], "The national rice. Fish, tomato, no apologies."),
  dish("Yassa Poulet", "🍗", "Africa", [senegal], "Chicken, onion, lemon. Bright enough to start a fight."),
  dish("Couscous", "🌾", "Africa", [morocco, algeria, tunisia], "Tiny pasta. The Maghreb will take it from here."),
  dish("Tagine", "🍲", "Africa", [morocco, algeria], "A conical pot and a long, fragrant argument."),
  dish("Injera", "🫓", "Africa", [ethiopia, eritrea], "Sour flatbread big enough for two flags."),
  dish("Doro Wat", "🍗", "Africa", [ethiopia], "Berbere chicken. Slow, red, and worth the wait."),
  dish("Nyama Choma", "🥩", "Africa", [kenya, tanzania], "Grilled meat, weekend energy, shared plate."),
  dish("Bunny Chow", "🍞", "Africa", [southAfrica], "Curry in a bread loaf. Durban invented comfort."),
  dish("Bobotie", "🍛", "Africa", [southAfrica], "Spiced mince under a savory custard. Cape Malay classic."),
  dish("Peri-Peri Chicken", "🍗", "Africa", [mozambique, portugal, southAfrica], "The chili traveled. The chicken became famous."),

  dish("Pasta Carbonara", "🍝", "Europe", [italy, unitedStates], "Rome says no cream. A lot of kitchens disagree."),
  dish("Pizza Margherita", "🍕", "Europe", [italy], "Tomato, mozzarella, basil. The original still watching."),
  dish("Lasagna", "🍝", "Europe", [italy], "Layers, cheese, and a pan that feeds a crowd."),
  dish("Tiramisu", "🍰", "Europe", [italy], "Coffee, cream, and a dessert people get possessive about."),
  dish("Croissant", "🥐", "Europe", [france, austria], "Vienna baked the crescent. Paris took the credit."),
  dish("Baguette", "🥖", "Europe", [france], "Crackly, daily, and legally serious in Paris."),
  dish("Escargot", "🐌", "Europe", [france], "Butter, garlic, and a dare dressed as dinner."),
  dish("Pain au Chocolat", "🍫", "Europe", [france], "Call it a chocolatine and watch the room split."),
  dish("Ratatouille", "🍆", "Europe", [france], "Summer vegetables, slowly, until they agree."),
  dish("Paella", "🥘", "Europe", [spain], "Saffron, socarrat, and no uninvited chorizo."),
  dish("Tortilla Española", "🍳", "Europe", [spain], "Potato, egg, onion optional. That optional is a war."),
  dish("Jamón Ibérico", "🍖", "Europe", [spain], "Acorn-fed, sliced thin, defended thickly."),
  dish("Churros", "🍩", "Europe", [spain, mexico], "Spain fried them. Mexico brought the chocolate."),
  dish("Fish and Chips", "🐟", "Europe", [england], "Crisp fish, salty chips, vinegar non-negotiable."),
  dish("Full English", "🍳", "Europe", [england], "Beans, egg, toast, and a morning that means it."),
  dish("Yorkshire Pudding", "🍞", "Europe", [england], "Crisp cup, gravy boat, Sunday loyalty test."),
  dish("Haggis", "🐑", "Europe", [scotland], "Oats, spice, and a legend in a casing."),
  dish("Welsh Rarebit", "🧀", "Europe", [wales], "Cheese sauce on toast. Wales would like the credit."),
  dish("Irish Stew", "🍲", "Europe", [ireland], "Lamb, potato, and weather you can eat."),
  dish("Wiener Schnitzel", "🥩", "Europe", [austria], "A thin cutlet in a very loud crust."),
  dish("Bratwurst", "🌭", "Europe", [germany], "Grilled, snappy, and not a hot dog. Officially."),
  dish("Currywurst", "🌭", "Europe", [germany], "Sausage, ketchup, curry powder. Berlin after midnight."),
  dish("Belgian Fries", "🍟", "Europe", [belgium, france], "Fried potatoes. France and Belgium are not calm."),
  dish("Belgian Waffles", "🧇", "Europe", [belgium], "Deep pockets, pearl sugar, tourist gravity."),
  dish("Moules Frites", "🦪", "Europe", [belgium], "Mussels, fries, and a pot in the middle."),
  dish("Fondue", "🫕", "Europe", [switzerland], "Molten cheese. Lose a cube, pay a silly price."),
  dish("Moussaka", "🍆", "Europe", [greece], "Eggplant, meat, béchamel. A Sunday project."),
  dish("Souvlaki", "🥙", "Europe", [greece], "Skewer, pita, lemon. Fast and fiercely local."),
  dish("Pierogi", "🥟", "Europe", [poland], "Stuffed, boiled, fried, and grandmother-approved."),
  dish("Goulash", "🍲", "Europe", [hungary], "Paprika stew. Hungary holds the original ladle."),
  dish("Borscht", "🍲", "Europe", [ukraine, russia, poland], "Beet soup, three flags, endless comments."),
  dish("Swedish Meatballs", "🍖", "Europe", [sweden], "Small, sauced, and not a furniture-store side."),
  dish("Surströmming", "🐟", "Europe", [sweden], "Open this outdoors. The world will still smell it."),
  dish("Danish Pastry", "🥐", "Europe", [denmark, austria], "Buttery layers. Austria would like a word about the name."),

  dish("Biryani", "🍛", "South Asia", [india, pakistan], "Saffron, spice, and a very friendly border incident."),
  dish("Butter Chicken", "🍗", "South Asia", [india], "Tomato, butter, and a gravy people fly for."),
  dish("Masala Dosa", "🥞", "South Asia", [india], "A crisp crepe the length of your arm."),
  dish("Samosa", "🥟", "South Asia", [india, pakistan], "The triangle that launched a thousand chutneys."),
  dish("Chicken Tikka Masala", "🍛", "South Asia", [england, india], "Glasgow or Delhi? The gravy will not testify."),
  dish("Vindaloo", "🌶️", "South Asia", [india, portugal], "Portugal sailed. Goa answered with vinegar and chili."),
  dish("Palak Paneer", "🥬", "South Asia", [india], "Spinach, cheese, and a color that means dinner."),
  dish("Chole Bhature", "🍛", "South Asia", [india], "Spiced chickpeas and a fried bread pillow."),
  dish("Tandoori Chicken", "🍗", "South Asia", [india, pakistan], "Yogurt, charcoal, and a red that stains the story."),
  dish("Dal Makhani", "🍲", "South Asia", [india], "Lentils cooked until they become velvet."),
  dish("Vada Pav", "🥔", "South Asia", [india], "Mumbai's spiced potato slider. Street royalty."),
  dish("Naan", "🫓", "South Asia", [india, pakistan], "Blistered bread. The basket is never big enough."),
  dish("Nihari", "🍲", "South Asia", [pakistan, india], "Overnight stew. Two countries stay up for it."),
  dish("Haleem", "🍲", "South Asia", [pakistan, india, iran], "A slow stew with a long guest list."),
  dish("Momos", "🥟", "South Asia", [nepal, china, india], "Himalayan dumplings with a full passport."),
  dish("Kottu Roti", "🥘", "South Asia", [sriLanka], "Chopped flatbread on a loud griddle."),

  dish("Peking Duck", "🦆", "East Asia", [china], "Lacquered skin. The pancakes are mandatory."),
  dish("Xiaolongbao", "🥟", "East Asia", [china], "Soup dumplings. Burn your mouth, then go back."),
  dish("Mapo Tofu", "🌶️", "East Asia", [china], "Numbing, spicy, and softer than it looks."),
  dish("Hot Pot", "🍲", "East Asia", [china], "A boiling middle and too many plates."),
  dish("Kung Pao Chicken", "🍗", "East Asia", [china], "Peanuts, chilies, and a famous name."),
  dish("Char Siu", "🍖", "East Asia", [hongKong, china], "Lacquered barbecue pork. Sweet, salty, glossy."),
  dish("Sushi", "🍣", "East Asia", [japan], "The original. Grocery-store rolls can wait outside."),
  dish("Ramen", "🍜", "East Asia", [japan, china], "The bowl is Japanese. The noodle argument is ancient."),
  dish("Onigiri", "🍙", "East Asia", [japan], "A rice ball with a secret in the middle."),
  dish("Tonkatsu", "🍱", "East Asia", [japan], "A pork cutlet in a shatteringly crisp coat."),
  dish("Gyoza", "🥟", "East Asia", [japan, china], "Potstickers with a layover in Tokyo."),
  dish("Natto", "🫘", "East Asia", [japan], "Sticky, loud, and strangely loyal fans."),
  dish("Tempura", "🍤", "East Asia", [japan, portugal], "Japan perfected the batter. Portugal started the fry."),
  dish("Bibimbap", "🍲", "East Asia", [korea], "Rice, vegetables, egg, and a good stir."),
  dish("Kimchi", "🥬", "East Asia", [korea], "Fermented, fiery, and not a suggestion."),
  dish("Korean Fried Chicken", "🍗", "East Asia", [korea], "Thin crust, sticky glaze, second order incoming."),
  dish("Tteokbokki", "🌶️", "East Asia", [korea], "Chewy rice cakes in a red, sweet sauce."),
  dish("Boba Tea", "🧋", "East Asia", [taiwan], "Tea, sugar, and pearls you have to chew."),
  dish("Beef Noodle Soup", "🍜", "East Asia", [taiwan], "Rich broth, noodles, a Taipei breakfast or midnight."),

  dish("Pho", "🍲", "Southeast Asia", [vietnam], "Broth that takes all day and starts conversations."),
  dish("Banh Mi", "🥖", "Southeast Asia", [vietnam], "A crackly roll with herbs and too many good ideas."),
  dish("Pad Thai", "🍜", "Southeast Asia", [thailand], "Sweet, sour, noodle, peanut. A national tangle."),
  dish("Tom Yum", "🍲", "Southeast Asia", [thailand], "Sour, hot, lemongrass. A soup with a point of view."),
  dish("Green Curry", "🍛", "Southeast Asia", [thailand], "Coconut, basil, and a green that means chili."),
  dish("Mango Sticky Rice", "🥭", "Southeast Asia", [thailand], "Sweet rice, salty coconut, ripe mango."),
  dish("Nasi Lemak", "🍚", "Southeast Asia", [malaysia], "Coconut rice, sambal, and a morning that slaps."),
  dish("Nasi Goreng", "🍚", "Southeast Asia", [indonesia], "Fried rice with a sweet soy swagger."),
  dish("Rendang", "🥩", "Southeast Asia", [indonesia, malaysia], "Dry, intense, and claimed on both sides of the strait."),
  dish("Laksa", "🍜", "Southeast Asia", [malaysia, singapore], "Coconut, chili, and a cross-causeway stare."),
  dish("Satay", "🍢", "Southeast Asia", [indonesia, malaysia, singapore], "Peanut sauce diplomacy on a stick."),
  dish("Hainanese Chicken Rice", "🍗", "Southeast Asia", [singapore, malaysia], "Poached chicken, oily rice, two cities, one obsession."),
  dish("Adobo", "🍗", "Southeast Asia", [philippines], "Vinegar, soy, garlic. The home-cooked standard."),
  dish("Halo-Halo", "🍧", "Southeast Asia", [philippines], "Ice, beans, jelly, milk. A dessert pileup."),
  dish("Balut", "🥚", "Southeast Asia", [philippines, vietnam], "A dare, a snack, a culture shock."),
  dish("Durian", "🍈", "Southeast Asia", [malaysia, thailand, indonesia], "Illegal in some hotels. Correct in others."),

  dish("Tacos", "🌮", "Americas", [mexico], "The gold standard. Hard shells can wait outside."),
  dish("Burrito", "🌯", "Americas", [mexico, unitedStates], "The wrap is Mexican. The oversized one started a sequel."),
  dish("Guacamole", "🥑", "Americas", [mexico], "Avocado, lime, and a bowl that empties itself."),
  dish("Tamales", "🫔", "Americas", [mexico], "Masa, filling, a husk, a holiday's worth of work."),
  dish("Mole Poblano", "🍗", "Americas", [mexico], "Chili, chocolate, and a sauce with a family tree."),
  dish("Elote", "🌽", "Americas", [mexico], "Corn, mayo, chili, cheese. Street-corner luxury."),
  dish("Pineapple Pizza", "🍕", "Americas", [canada, unitedStates], "A Canadian invention the world refuses to forgive."),
  dish("Hamburger", "🍔", "Americas", [unitedStates, germany], "Named for a German city. Claimed by an American grill."),
  dish("Hot Dog", "🌭", "Americas", [unitedStates, germany], "Frankfurt, Vienna, or a baseball park."),
  dish("BBQ Ribs", "🍖", "Americas", [unitedStates], "Smoke, glaze, and a napkin you will lose."),
  dish("Mac and Cheese", "🧀", "Americas", [unitedStates], "Elbows, cheddar, and a comfort that will not share."),
  dish("Buffalo Wings", "🍗", "Americas", [unitedStates], "Frank's, butter, and a town in New York."),
  dish("Gumbo", "🍲", "Americas", [unitedStates], "Roux, rice, and a pot that feeds Louisiana."),
  dish("Lobster Roll", "🦞", "Americas", [unitedStates], "Cold or hot, butter or mayo. New England splits."),
  dish("Poutine", "🍟", "Americas", [canada], "Fries, curds, gravy. A late-night national treasure."),
  dish("Butter Tarts", "🥧", "Americas", [canada], "Gooey, sweet, and runnier than your aunt allows."),
  dish("Feijoada", "🍲", "Americas", [brazil], "Black beans, pork, and a Saturday that lasts."),
  dish("Pão de Queijo", "🧀", "Americas", [brazil], "Cheese bread. Crisp edge, chewy middle, no stopping."),
  dish("Açaí Bowl", "🫐", "Americas", [brazil], "Purple, cold, and now a global breakfast costume."),
  dish("Churrasco", "🥩", "Americas", [brazil], "Skewers, salt, and a parade of meat."),
  dish("Empanadas", "🥟", "Americas", [argentina, chile, colombia], "The fold is regional. The pride is not."),
  dish("Asado", "🥩", "Americas", [argentina], "Fire, beef, and an afternoon that becomes the meal."),
  dish("Ceviche", "🐟", "Americas", [peru], "Citrus, fish, and a coast that got there first."),
  dish("Arepas", "🫓", "Americas", [venezuela, colombia], "Corn cakes, two capitals, zero surrender."),
  dish("Gallo Pinto", "🍚", "Americas", [costaRica, nicaragua], "Rice and beans, and a border that notices."),
  dish("Pupusas", "🫓", "Americas", [elSalvador], "Stuffed corn cakes. Curtido on the side, always."),
  dish("Ropa Vieja", "🥩", "Americas", [cuba], "Shredded beef. The name means old clothes. The flavor does not."),
  dish("Jerk Chicken", "🍗", "Americas", [jamaica], "Allspice, scotch bonnet, and smoke."),

  dish("Vegemite", "🍞", "Oceania", [australia], "Salty, black, and a personality test on toast."),
  dish("Meat Pie", "🥧", "Oceania", [australia], "A handheld gravy situation. Football optional."),
  dish("Lamington", "🍰", "Oceania", [australia], "Sponge, chocolate, coconut. A bake-sale weapon."),
  dish("Pavlova", "🍰", "Oceania", [australia, newZealand], "A soft meringue with two passports."),
  dish("Hangi", "🍖", "Oceania", [newZealand], "Food cooked underground. Patience tastes like smoke."),
  dish("Fairy Bread", "🍞", "Oceania", [australia], "Butter, sprinkles, childhood. Adults may still vote."),
  dish("Hokey Pokey Ice Cream", "🍨", "Oceania", [newZealand], "Vanilla with honeycomb. A very serious scoop."),

  dish("Pilaf / Plov / Polo", "🍚", "Caucasus & Central Asia", [uzbekistan, iran, turkey, afghanistan], "One rice, four passports, zero peace."),
  dish("Khachapuri", "🧀", "Caucasus & Central Asia", [georgia], "Cheese bread with an egg in the middle. A boat you eat."),
  dish("Khinkali", "🥟", "Caucasus & Central Asia", [georgia], "Soup dumplings with a handle you do not eat. Allegedly."),
  dish("Khorovats", "🥩", "Caucasus & Central Asia", [armenia], "Armenian barbecue. Fire, salt, and a long table."),
  dish("Qutab", "🫓", "Caucasus & Central Asia", [azerbaijan], "A folded flatbread, greens or meat, griddle-hot."),
  dish("Samsa", "🥟", "Caucasus & Central Asia", [uzbekistan], "Baked pastry, lamb, and a tandoor tan."),
  dish("Lagman", "🍜", "Caucasus & Central Asia", [kyrgyzstan, uzbekistan, china], "Hand-pulled noodles across the steppe."),
  dish("Manti", "🥟", "Caucasus & Central Asia", [turkey, uzbekistan, kyrgyzstan], "Tiny dumplings, huge opinions."),

  dish("Espresso", "☕", "Drinks", [italy], "A small cup with a large opinion about seconds."),
  dish("Chai", "🍵", "Drinks", [india], "Spice, milk, and a stove that never really turns off."),
  dish("Sake", "🍶", "Drinks", [japan], "Rice, patience, and a ceramic cup."),
  dish("Soju", "🥃", "Drinks", [korea], "Clean, green-bottle, and rarely just one."),
  dish("Tequila", "🥃", "Drinks", [mexico], "Agave, lime, and a reputation it only partly earned."),
  dish("Caipirinha", "🍸", "Drinks", [brazil], "Cachaça, lime, sugar. Rio in a short glass."),
  dish("Pisco Sour", "🍸", "Drinks", [peru, chile], "Two countries, one sour, no treaty."),
  dish("Mojito", "🍸", "Drinks", [cuba], "Mint, rum, lime. Crushed ice and a loud bar."),
  dish("Ayran", "🥛", "Drinks", [turkey], "Yogurt, salt, and the right thing next to a grill."),
  dish("Lassi", "🥛", "Drinks", [india], "Sweet, salty, or mango. A blender with opinions."),
  dish("Mate", "🧉", "Drinks", [argentina, uruguay], "A shared gourd. Two countries, one metal straw."),
  dish("Turkish Coffee", "☕", "Drinks", [turkey], "Fine grounds, a small cup, and the future in the silt."),
  dish("Guinness", "🍺", "Drinks", [ireland], "Dark, creamy, and a pour that takes its time."),
  dish("Irn-Bru", "🥤", "Drinks", [scotland], "Orange, fizzy, and Scotland's other national drink."),
];

const ids = new Set<string>();
for (const food of FOODS) {
  if (!food.id || ids.has(food.id)) {
    throw new Error(`Bad or duplicate food id: ${food.id || food.name}`);
  }
  ids.add(food.id);
  if (food.origins.length === 0) throw new Error(`No origin for ${food.id}`);
}

export const FOOD_BY_ID: ReadonlyMap<string, FoodSeed> = new Map(FOODS.map((food) => [food.id, food]));

export const REGIONS: Region[] = [
  "Middle East",
  "Africa",
  "Europe",
  "South Asia",
  "East Asia",
  "Southeast Asia",
  "Americas",
  "Oceania",
  "Caucasus & Central Asia",
  "Drinks",
];
