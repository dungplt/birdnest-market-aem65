package com.birdnest.market.aem.common.models;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import io.wcm.testing.mock.aem.junit5.AemContext;
import io.wcm.testing.mock.aem.junit5.AemContextExtension;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

@ExtendWith(AemContextExtension.class)
class LanguageSwitchTest {

  private final AemContext context = new AemContext();

  @BeforeEach
  void createSite() {
    context.addModelsForClasses(LanguageSwitch.class);
    createPage("/content/site", null);
    createPage("/content/site/en", "en");
    createPage("/content/site/en/products", null);
    createPage("/content/site/en/products/detail", null);
    createPage("/content/site/vi", "vi");
  }

  @Test
  void listsBothLanguagesOfTheSite() {
    List<LanguageSwitch.Language> languages = languagesAt("/content/site/en");

    assertEquals(List.of("en", "vi"), codes(languages));
    assertEquals(
        List.of("English", "Tiếng Việt"),
        languages.stream().map(LanguageSwitch.Language::getName).collect(Collectors.toList()));
    assertEquals(List.of("/content/site/en.html", "/content/site/vi.html"), links(languages));
  }

  @Test
  void marksTheCurrentLanguage() {
    assertEquals(List.of("vi"), currentCodes(languagesAt("/content/site/vi")));
  }

  @Test
  void linksToTheHomePageFromADeeperPage() {
    List<LanguageSwitch.Language> languages = languagesAt("/content/site/en/products/detail");

    assertEquals(List.of("/content/site/en.html", "/content/site/vi.html"), links(languages));
    assertEquals(List.of("en"), currentCodes(languages));
  }

  @Test
  void ignoresPagesWithoutALanguage() {
    createPage("/content/site/about", null);

    assertEquals(List.of("en", "vi"), codes(languagesAt("/content/site/en")));
  }

  @Test
  void isEmptyOutsideASite() {
    createPage("/conf/other", null);
    createPage("/conf/other/en", "en");
    createPage("/content/lonely", null);

    assertTrue(languagesAt("/conf/other/en").isEmpty());
    assertTrue(languagesAt("/content/lonely").isEmpty());
  }

  private void createPage(String path, String language) {
    context.create().page(path, null,
        language == null ? Map.of() : Map.of("jcr:language", language));
  }

  private List<LanguageSwitch.Language> languagesAt(String path) {
    context.currentPage(path);
    return context.request().adaptTo(LanguageSwitch.class).getLanguages();
  }

  private static List<String> codes(List<LanguageSwitch.Language> languages) {
    return languages.stream()
        .map(LanguageSwitch.Language::getLanguage)
        .collect(Collectors.toList());
  }

  private static List<String> currentCodes(List<LanguageSwitch.Language> languages) {
    return codes(
        languages.stream().filter(LanguageSwitch.Language::isCurrent).collect(Collectors.toList()));
  }

  private static List<String> links(List<LanguageSwitch.Language> languages) {
    return languages.stream().map(LanguageSwitch.Language::getLink).collect(Collectors.toList());
  }
}
