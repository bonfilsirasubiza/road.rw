package com.roadnet.config;

import com.roadnet.model.Country;
import com.roadnet.model.Interest;
import com.roadnet.model.Language;
import com.roadnet.repository.CountryRepository;
import com.roadnet.repository.InterestRepository;
import com.roadnet.repository.LanguageRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Order(1)
public class ReferenceDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(ReferenceDataSeeder.class);

    private final CountryRepository countryRepository;
    private final InterestRepository interestRepository;
    private final LanguageRepository languageRepository;

    public ReferenceDataSeeder(CountryRepository countryRepository,
                               InterestRepository interestRepository,
                               LanguageRepository languageRepository) {
        this.countryRepository = countryRepository;
        this.interestRepository = interestRepository;
        this.languageRepository = languageRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (countryRepository.count() > 0) {
            log.info("Reference data already seeded ({} countries)", countryRepository.count());
            return;
        }

        seedCountries();
        seedInterests();
        seedLanguages();

        log.info("Seeded reference data successfully");
    }

    private void seedCountries() {
        String[][] countries = {
                {"Rwanda", "RW", "\uD83C\uDDF7\uD83C\uDDFC"}, {"Uganda", "UG", "\uD83C\uDDFA\uD83C\uDDFE"},
                {"Kenya", "KE", "\uD83C\uDDF0\uD83C\uDDEA"}, {"Tanzania", "TZ", "\uD83C\uDDF9\uD83C\uDDFF"},
                {"Burundi", "BI", "\uD83C\uDDE7\uD83C\uDDEE"}, {"Ethiopia", "ET", "\uD83C\uDDEA\uD83C\uDDF9"},
                {"Nigeria", "NG", "\uD83C\uDDF3\uD83C\uDDEC"}, {"Ghana", "GH", "\uD83C\uDDEC\uD83C\uDDED"},
                {"Senegal", "SN", "\uD83C\uDDF8\uD83C\uDDF3"}, {"South Africa", "ZA", "\uD83C\uDDFF\uD83C\uDDE6"},
                {"DR Congo", "CD", "\uD83C\uDDE8\uD83C\uDDE9"}, {"Egypt", "EG", "\uD83C\uDDEA\uD83C\uDDEC"},
                {"Morocco", "MA", "\uD83C\uDDF2\uD83C\uDDE6"}, {"Côte d'Ivoire", "CI", "\uD83C\uDDE8\uD83C\uDDEE"},
                {"Cameroon", "CM", "\uD83C\uDDE8\uD83C\uDDF2"}, {"Zambia", "ZM", "\uD83C\uDDFF\uD83C\uDDF2"},
                {"Mozambique", "MZ", "\uD83C\uDDF2\uD83C\uDDFF"}, {"Angola", "AO", "\uD83C\uDDE6\uD83C\uDDF4"},
                {"United Kingdom", "GB", "\uD83C\uDDEC\uD83C\uDDE7"}, {"United States", "US", "\uD83C\uDDFA\uD83C\uDDF8"},
                {"Canada", "CA", "\uD83C\uDDE8\uD83C\uDDE6"}, {"France", "FR", "\uD83C\uDDEB\uD83C\uDDF7"},
                {"Germany", "DE", "\uD83C\uDDE9\uD83C\uDDEA"}, {"Italy", "IT", "\uD83C\uDDEE\uD83C\uDDF9"},
                {"Spain", "ES", "\uD83C\uDDEA\uD83C\uDDF8"}, {"Portugal", "PT", "\uD83C\uDDF5\uD83C\uDDF9"},
                {"Netherlands", "NL", "\uD83C\uDDF3\uD83C\uDDF1"}, {"Belgium", "BE", "\uD83C\uDDE7\uD83C\uDDEA"},
                {"Switzerland", "CH", "\uD83C\uDDE8\uD83C\uDDED"}, {"Sweden", "SE", "\uD83C\uDDF8\uD83C\uDDEA"},
                {"Norway", "NO", "\uD83C\uDDF3\uD83C\uDDF4"}, {"Denmark", "DK", "\uD83C\uDDE9\uD83C\uDDF0"},
                {"Ireland", "IE", "\uD83C\uDDEE\uD83C\uDDEA"}, {"India", "IN", "\uD83C\uDDEE\uD83C\uDDF3"},
                {"China", "CN", "\uD83C\uDDE8\uD83C\uDDF3"}, {"Japan", "JP", "\uD83C\uDDEF\uD83C\uDDF5"},
                {"Brazil", "BR", "\uD83C\uDDE7\uD83C\uDDF7"}, {"Mexico", "MX", "\uD83C\uDDF2\uD83C\uDDFD"},
                {"Argentina", "AR", "\uD83C\uDDE6\uD83C\uDDF7"}, {"Australia", "AU", "\uD83C\uDDE6\uD83C\uDDFA"}
        };
        for (String[] c : countries) {
            countryRepository.save(new Country(c[0], c[1], c[2]));
        }
    }

    private void seedInterests() {
        String[] interests = {
                "Travel", "Food", "Photography", "Music", "Sports", "Books", "Cooking",
                "Art", "Film", "Dance", "Hiking", "Fitness", "Languages", "Volunteering",
                "Technology", "Fashion", "Nature", "Gaming", "Writing", "Culture",
                "Business", "Wellness", "Music Production", "Entrepreneurship"
        };
        for (String name : interests) {
            interestRepository.save(new Interest(name, false));
        }
    }

    private void seedLanguages() {
        String[][] languages = {
                {"English", "en"}, {"English (United Kingdom)", "en-GB"}, {"English (United States)", "en-US"},
                {"French", "fr"}, {"Spanish", "es"}, {"Portuguese", "pt"}, {"Arabic", "ar"},
                {"Swahili", "sw"}, {"Kinyarwanda", "rw"}, {"Mandarin", "zh"}, {"Hindi", "hi"},
                {"Italian", "it"}, {"German", "de"}, {"Japanese", "ja"}, {"Korean", "ko"},
                {"Yoruba", "yo"}, {"Wolof", "wo"}, {"Twi", "tw"}, {"Dutch", "nl"}, {"Russian", "ru"},
                {"Turkish", "tr"}, {"Amharic", "am"}, {"Zulu", "zu"}, {"Igbo", "ig"}, {"Hausa", "ha"},
                {"Gujarati", "gu"}, {"Lingala", "ln"}, {"Swedish", "sv"}
        };
        for (String[] l : languages) {
            languageRepository.save(new Language(l[0], l[1]));
        }
    }
}