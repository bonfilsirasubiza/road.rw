package com.roadnet.config;

import com.roadnet.model.City;
import com.roadnet.model.Country;
import com.roadnet.repository.CityRepository;
import com.roadnet.repository.CountryRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
@Order(2)
public class CitySeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(CitySeeder.class);

    private final CityRepository cityRepository;
    private final CountryRepository countryRepository;

    public CitySeeder(CityRepository cityRepository, CountryRepository countryRepository) {
        this.cityRepository = cityRepository;
        this.countryRepository = countryRepository;
    }

    private static final Map<String, String> PHONE_CODES = Map.ofEntries(
            Map.entry("RW", "+250"), Map.entry("UG", "+256"), Map.entry("KE", "+254"),
            Map.entry("TZ", "+255"), Map.entry("BI", "+257"), Map.entry("ET", "+251"),
            Map.entry("NG", "+234"), Map.entry("GH", "+233"), Map.entry("SN", "+221"),
            Map.entry("ZA", "+27"), Map.entry("CD", "+243"), Map.entry("EG", "+20"),
            Map.entry("MA", "+212"), Map.entry("CI", "+225"), Map.entry("CM", "+237"),
            Map.entry("ZM", "+260"), Map.entry("MZ", "+258"), Map.entry("AO", "+244"),
            Map.entry("GB", "+44"), Map.entry("US", "+1"), Map.entry("CA", "+1"),
            Map.entry("FR", "+33"), Map.entry("DE", "+49"), Map.entry("IT", "+39"),
            Map.entry("ES", "+34"), Map.entry("PT", "+351"), Map.entry("NL", "+31"),
            Map.entry("BE", "+32"), Map.entry("CH", "+41"), Map.entry("SE", "+46"),
            Map.entry("NO", "+47"), Map.entry("DK", "+45"), Map.entry("IE", "+353"),
            Map.entry("IN", "+91"), Map.entry("CN", "+86"), Map.entry("JP", "+81"),
            Map.entry("BR", "+55"), Map.entry("MX", "+52"), Map.entry("AR", "+54"),
            Map.entry("AU", "+61")
    );

    private void backfillPhoneCodes() {
        if (PHONE_CODES.isEmpty()) {
            return;
        }
        int[] updated = {0};
        for (var e : PHONE_CODES.entrySet()) {
            countryRepository.findByCodeIgnoreCase(e.getKey()).ifPresent(c -> {
                if (c.getPhoneCode() == null || c.getPhoneCode().isBlank()) {
                    c.setPhoneCode(e.getValue());
                    countryRepository.save(c);
                    updated[0]++;
                }
            });
        }
        if (updated[0] > 0) {
            log.info("Backfilled phone codes for {} countries", updated[0]);
        }
    }

    @Override
    @Transactional
    public void run(String... args) {
        backfillPhoneCodes();
        if (cityRepository.count() > 0) {
            log.info("Cities already seeded ({} cities)", cityRepository.count());
            return;
        }
        Map<String, List<String>> byCode = new HashMap<>();
        byCode.put("RW", List.of("Kigali", "Butare", "Musanze", "Gisenyi", "Huye", "Rubavu", "Nyagatare", "Muhanga", "Kayonza", "Rwamagana", "Karongi", "Nyanza", "Rusizi", "Nyamata", "Gicumbi", "Rulindo", "Bugesera", "Kamonyi", "Ngororero", "Gakenke"));
        byCode.put("UG", List.of("Kampala", "Entebbe", "Jinja", "Mbarara", "Gulu", "Mbale", "Masaka", "Fort Portal", "Arua", "Soroti", "Lira", "Tororo", "Busia", "Iganga", "Kabale", "Hoima", "Mukono", "Kasese", "Njeru", "Kira"));
        byCode.put("KE", List.of("Nairobi", "Mombasa", "Kisumu", "Nakuru", "Eldoret", "Thika", "Naivasha", "Machakos", "Embu", "Nyeri", "Kitale", "Malindi", "Garissa", "Kakamega", "Meru", "Bungoma", "Busia", "Lamu", "Narok", "Kericho"));
        byCode.put("TZ", List.of("Dar es Salaam", "Dodoma", "Arusha", "Mwanza", "Mbeya", "Zanzibar City", "Morogoro", "Tanga", "Kigoma", "Tabora", "Songea", "Musoma", "Iringa", "Bukoba", "Moshi", "Singida", "Shinyanga", "Dodoma", "Kahama", "Geita"));
        byCode.put("BI", List.of("Bujumbura", "Gitega", "Muyinga", "Ngozi", "Rumonge", "Kayanza", "Bururi", "Ruyigi", "Makamba", "Cibitoke", "Kirundo", "Karuzi", "Rutana", "Muramvya", "Cankuzo", "Isale", "Gatumba", "Mwaro", "Kanyosha", "Bugarama"));
        byCode.put("ET", List.of("Addis Ababa", "Dire Dawa", "Mekelle", "Gondar", "Bahir Dar", "Hawassa", "Adama", "Jimma", "Dessie", "Jijiga", "Shashamane", "Debre Markos", "Wolaita Sodo", "Arba Minch", "Harar", "Kombolcha", "Dilla", "Nekemete", "Debre Birhan", "Adigrat"));
        byCode.put("NG", List.of("Lagos", "Abuja", "Port Harcourt", "Ibadan", "Kano", "Kaduna", "Benin City", "Enugu", "Onitsha", "Aba", "Jos", "Ilorin", "Owerri", "Calabar", "Zaria", "Uyo", "Maiduguri", "Sokoto", "Warri", "Abeokuta"));
        byCode.put("GH", List.of("Accra", "Kumasi", "Tamale", "Takoradi", "Tema", "Cape Coast", "Sunyani", "Ho", "Koforidua", "Wa", "Bolgatanga", "Techiman", "Sekondi", "Obuasi", "Winneba", "Nkawkaw", "Dormaa", "Aflao", "Agona Swedru", "Keta"));
        byCode.put("SN", List.of("Dakar", "Touba", "Thiès", "Saint-Louis", "Kaolack", "Ziguinchor", "Rufisque", "Diourbel", "Louga", "Mbour", "Fatick", "Kolda", "Matam", "Sédhiou", "Kédougou", "Tambacounda", "Pikine", "Guédiawaye", "Joal-Fadiouth", "Oussouye"));
        byCode.put("ZA", List.of("Johannesburg", "Cape Town", "Durban", "Pretoria", "Port Elizabeth", "Bloemfontein", "East London", "Polokwane", "Nelspruit", "Kimberley", "Pietermaritzburg", "Soweto", "Sandton", "Rustenburg", "Welkom", "George", "Mthatha", "Witbank", "Vanderbijlpark", "Vereeniging"));
        byCode.put("CD", List.of("Kinshasa", "Lubumbashi", "Mbuji-Mayi", "Kisangani", "Goma", "Bukavu", "Kananga", "Matadi", "Kolwezi", "Mwene-Ditu", "Boma", "Uvira", "Likasi", "Beni", "Butembo", "Kindu", "Isiro", "Bunia", "Mbandaka", "Kalemie"));
        byCode.put("EG", List.of("Cairo", "Alexandria", "Giza", "Shubra El Kheima", "Port Said", "Suez", "Luxor", "Mansoura", "El-Mahalla El-Kubra", "Tanta", "Asyut", "Ismailia", "Faiyum", "Zagazig", "Aswan", "Damietta", "Damanhur", "Minya", "Beni Suef", "Sohag"));
        byCode.put("MA", List.of("Casablanca", "Rabat", "Marrakesh", "Fes", "Tangier", "Agadir", "Meknes", "Oujda", "Kenitra", "Tetouan", "Sale", "Nador", "Beni Mellal", "El Jadida", "Taza", "Settat", "Mohammedia", "Khouribga", "Ouarzazate", "Larache"));
        byCode.put("CI", List.of("Abidjan", "Bouaké", "Daloa", "Yamoussoukro", "San-Pédro", "Korhogo", "Man", "Gagnoa", "Divo", "Soubré", "Odienné", "Abengourou", "Bondoukou", "Ferkessédougou", "Séguéla", "Boundiali", "Grand-Bassam", "Tiassalé", "Agnibilékrou", "Guiglo"));
        byCode.put("CM", List.of("Douala", "Yaoundé", "Garoua", "Bamenda", "Maroua", "Bafoussam", "Ngaoundéré", "Bertoua", "Edéa", "Kumba", "Nkongsamba", "Limbe", "Buea", "Kribi", "Bafang", "Ebolowa", "Mbalmayo", "Foumban", "Kousseri", "Dschang"));
        byCode.put("ZM", List.of("Lusaka", "Kitwe", "Ndola", "Kabwe", "Livingstone", "Chingola", "Mufulira", "Luanshya", "Kasama", "Chipata", "Solwezi", "Mongu", "Mansa", "Choma", "Mazabuka", "Kafue", "Siavonga", "Chililabombwe", "Kapiri Mposhi", "Nakonde"));
        byCode.put("MZ", List.of("Maputo", "Beira", "Nampula", "Matola", "Chimoio", "Nacala", "Quelimane", "Tete", "Xai-Xai", "Pemba", "Inhambane", "Lichinga", "Dondo", "Gurue", "Mocuba", "Manica", "Angoche", "Vilankulo", "Moatize", "Cuamba"));
        byCode.put("AO", List.of("Luanda", "Huambo", "Lobito", "Benguela", "Lubango", "Malanje", "Namibe", "Soyo", "Cabinda", "Uíge", "Kuito", "Mbanza-Kongo", "Sumbe", "Malanje", "Caxito", "Menongue", "N'dalatando", "Dundo", "Camacupa", "Catumbela"));
        byCode.put("GB", List.of("London", "Manchester", "Birmingham", "Liverpool", "Leeds", "Glasgow", "Edinburgh", "Bristol", "Cardiff", "Belfast", "Newcastle", "Nottingham", "Sheffield", "Brighton", "Leicester", "Oxford", "Cambridge", "Southampton", "Portsmouth", "Coventry"));
        byCode.put("US", List.of("New York", "Los Angeles", "Chicago", "Houston", "Phoenix", "Philadelphia", "San Antonio", "San Diego", "Dallas", "San Jose", "Austin", "Jacksonville", "Fort Worth", "Columbus", "Charlotte", "San Francisco", "Indianapolis", "Seattle", "Denver", "Boston"));
        byCode.put("CA", List.of("Toronto", "Montreal", "Vancouver", "Calgary", "Edmonton", "Ottawa", "Winnipeg", "Quebec City", "Hamilton", "Kitchener", "London", "Halifax", "Victoria", "Saskatoon", "Fredericton", "Regina", "St. John's", "Oshawa", "Windsor", "Saskatoon"));
        byCode.put("FR", List.of("Paris", "Marseille", "Lyon", "Toulouse", "Nice", "Nantes", "Montpellier", "Strasbourg", "Bordeaux", "Lille", "Rennes", "Reims", "Toulon", "Saint-Étienne", "Le Havre", "Dijon", "Angers", "Nîmes", "Grenoble", "Tours"));
        byCode.put("DE", List.of("Berlin", "Hamburg", "Munich", "Cologne", "Frankfurt", "Stuttgart", "Düsseldorf", "Dortmund", "Essen", "Leipzig", "Bremen", "Dresden", "Hanover", "Nuremberg", "Duisburg", "Bochum", "Wuppertal", "Bielefeld", "Bonn", "Münster"));
        byCode.put("IT", List.of("Rome", "Milan", "Naples", "Turin", "Palermo", "Genoa", "Bologna", "Florence", "Bari", "Catania", "Venice", "Verona", "Messina", "Padua", "Trieste", "Brescia", "Parma", "Prato", "Modena", "Reggio Calabria"));
        byCode.put("ES", List.of("Madrid", "Barcelona", "Valencia", "Seville", "Zaragoza", "Málaga", "Murcia", "Palma de Mallorca", "Las Palmas", "Bilbao", "Alicante", "Córdoba", "Valladolid", "Vigo", "Gijón", "L'Hospitalet", "Vitoria-Gasteiz", "A Coruña", "Granada", "Elche"));
        byCode.put("PT", List.of("Lisbon", "Porto", "Braga", "Coimbra", "Faro", "Setúbal", "Aveiro", "Viseu", "Évora", "Cascais", "Guimarães", "Vila Nova de Gaia", "Sintra", "Almada", "Oeiras", "Amadora", "Funchal", "Ponta Delgada", "Angra do Heroísmo", "Leiria"));
        byCode.put("NL", List.of("Amsterdam", "Rotterdam", "The Hague", "Utrecht", "Eindhoven", "Groningen", "Tilburg", "Almere", "Breda", "Nijmegen", "Haarlem", "Arnhem", "Enschede", "Apeldoorn", "Amersfoort", "Zwolle", "Leiden", "Hague", "Delft", "Maastricht"));
        byCode.put("BE", List.of("Brussels", "Antwerp", "Ghent", "Charleroi", "Liège", "Bruges", "Namur", "Leuven", "Mons", "Aalst", "Mechelen", "Kortrijk", "Hasselt", "Ostend", "Sint-Niklaas", "Tournai", "Genk", "Waterloo", "Mouscron", "Verviers"));
        byCode.put("CH", List.of("Zurich", "Geneva", "Basel", "Lausanne", "Bern", "Winterthur", "Lucerne", "St. Gallen", "Lugano", "Biel", "Thun", "Bellinzona", "Fribourg", "Neuchâtel", "Chur", "Sion", "Aarau", "Uster", "Vernier", "Montreux"));
        byCode.put("SE", List.of("Stockholm", "Gothenburg", "Malmö", "Uppsala", "Västerås", "Örebro", "Linköping", "Helsingborg", "Jönköping", "Norrköping", "Lund", "Umeå", "Gävle", "Borås", "Södertälje", "Östersund", "Eskilstuna", "Halmstad", "Karlstad", "Sundsvall"));
        byCode.put("NO", List.of("Oslo", "Bergen", "Trondheim", "Stavanger", "Drammen", "Fredrikstad", "Kristiansand", "Sandnes", "Tromsø", "Sarpsborg", "Skien", "Ålesund", "Sandefjord", "Haugesund", "Bodø", "Arendal", "Moss", "Tønsberg", "Porsgrunn", "Narvik"));
        byCode.put("DK", List.of("Copenhagen", "Aarhus", "Odense", "Aalborg", "Esbjerg", "Randers", "Kolding", "Horsens", "Vejle", "Roskilde", "Herning", "Silkeborg", "Hillerød", "Helsingør", "Næstved", "Frederikshavn", "Viborg", "Køge", "Holstebro", "Slagelse"));
        byCode.put("IE", List.of("Dublin", "Cork", "Limerick", "Galway", "Waterford", "Drogheda", "Dundalk", "Swords", "Bray", "Navan", "Kilkenny", "Ennis", "Tralee", "Carlow", "Naas", "Athlone", "Portlaoise", "Mullingar", "Wexford", "Sligo"));
        byCode.put("IN", List.of("Mumbai", "Delhi", "Bengaluru", "Hyderabad", "Ahmedabad", "Chennai", "Kolkata", "Surat", "Pune", "Jaipur", "Lucknow", "Kanpur", "Nagpur", "Indore", "Thane", "Bhopal", "Visakhapatnam", "Patna", "Vadodara", "Ghaziabad"));
        byCode.put("CN", List.of("Shanghai", "Beijing", "Shenzhen", "Guangzhou", "Chengdu", "Chongqing", "Wuhan", "Xi'an", "Hangzhou", "Nanjing", "Tianjin", "Suzhou", "Dongguan", "Qingdao", "Shenyang", "Zhengzhou", "Dalian", "Jinan", "Harbin", "Changsha"));
        byCode.put("JP", List.of("Tokyo", "Osaka", "Kyoto", "Yokohama", "Nagoya", "Sapporo", "Fukuoka", "Kobe", "Hiroshima", "Sendai", "Kawasaki", "Saitama", "Kitakyushu", "Chiba", "Sakai", "Nara", "Niigata", "Okayama", "Kumamoto", "Hamamatsu"));
        byCode.put("BR", List.of("São Paulo", "Rio de Janeiro", "Brasília", "Salvador", "Fortaleza", "Belo Horizonte", "Manaus", "Curitiba", "Recife", "Porto Alegre", "Goiânia", "Belém", "Guarulhos", "Campinas", "São Luís", "Natal", "Maceió", "Teresina", "Campo Grande", "João Pessoa"));
        byCode.put("MX", List.of("Mexico City", "Guadalajara", "Monterrey", "Puebla", "Tijuana", "León", "Juárez", "Querétaro", "Mérida", "Cancún", "San Luis Potosí", "Toluca", "Mexicali", "Hermosillo", "Aguascalientes", "Chihuahua", "Culiacán", "Morelia", "Tampico", "Acapulco"));
        byCode.put("AR", List.of("Buenos Aires", "Córdoba", "Rosario", "Mendoza", "La Plata", "Mar del Plata", "San Miguel de Tucumán", "Salta", "Santa Fe", "Corrientes", "Bahía Blanca", "Posadas", "Neuquén", "Paraná", "San Juan", "Resistencia", "San Salvador de Jujuy", "Formosa", "Comodoro Rivadavia", "Río Cuarto"));
        byCode.put("AU", List.of("Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide", "Gold Coast", "Canberra", "Newcastle", "Wollongong", "Hobart", "Geelong", "Cairns", "Darwin", "Toowoomba", "Ballarat", "Bendigo", "Launceston", "Mackay", "Rockhampton", "Townsville"));

        int seeded = 0;
        int skipped = 0;
        for (Map.Entry<String, List<String>> e : byCode.entrySet()) {
            Country country = countryRepository.findByCodeIgnoreCase(e.getKey()).orElse(null);
            if (country == null) {
                skipped++;
                continue;
            }
            for (String name : e.getValue()) {
                if (!cityRepository.existsByNameIgnoreCaseAndCountryId(name, country.getId())) {
                    cityRepository.save(new City(name, country));
                    seeded++;
                }
            }
        }
        log.info("Seeded {} cities ({}) skipped unknown countries", seeded, skipped);
    }
}
