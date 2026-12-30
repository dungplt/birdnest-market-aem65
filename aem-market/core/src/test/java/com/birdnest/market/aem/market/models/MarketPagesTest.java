package com.birdnest.market.aem.market.models;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import io.wcm.testing.mock.aem.junit5.AemContext;
import io.wcm.testing.mock.aem.junit5.AemContextExtension;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

@ExtendWith(AemContextExtension.class)
class MarketPagesTest {

  private final AemContext context = new AemContext();

  @BeforeEach
  void createSite() {
    context.addModelsForClasses(MarketPages.class);
    createPage("/content/site", null);
    createPage("/content/site/en", "en");
    createPage("/content/site/en/posts", null);
    createPage("/content/site/en/posts/more", null);
    createPage("/content/site/vi", "vi");
  }

  @Test
  void linksToThePagesOfTheEnglishTree() {
    assertLinks("en", pagesAt("/content/site/en"));
  }

  @Test
  void linksToThePagesOfTheVietnameseTree() {
    assertLinks("vi", pagesAt("/content/site/vi"));
  }

  @Test
  void linksFromAPageBelowAPage() {
    MarketPages pages = pagesAt("/content/site/en/posts/more");

    assertLinks("en", pages);
    assertFalse(pages.isHome());
    assertFalse(pages.isPosts());
  }

  @Test
  void marksTheHomePageAndThePostListPage() {
    MarketPages home = pagesAt("/content/site/en");
    assertTrue(home.isHome());
    assertFalse(home.isPosts());

    MarketPages posts = pagesAt("/content/site/en/posts");
    assertFalse(posts.isHome());
    assertTrue(posts.isPosts());
  }

  @Test
  void hasNoLinksOutsideALanguageTree() {
    createPage("/conf/other", "en");

    for (String path : new String[] {"/content/site", "/conf/other"}) {
      MarketPages pages = pagesAt(path);

      assertNull(pages.getHomeLink(), path);
      assertNull(pages.getPostsLink(), path);
      assertNull(pages.getPostLink(), path);
      assertNull(pages.getStoreLink(), path);
      assertFalse(pages.isHome(), path);
      assertFalse(pages.isPosts(), path);
    }
  }

  private void createPage(String path, String language) {
    context.create().page(path, null,
        language == null ? Map.of() : Map.of("jcr:language", language));
  }

  private MarketPages pagesAt(String path) {
    context.currentPage(path);
    return context.request().adaptTo(MarketPages.class);
  }

  private static void assertLinks(String language, MarketPages pages) {
    String home = "/content/site/" + language;
    assertEquals(home + ".html", pages.getHomeLink());
    assertEquals(home + "/posts.html", pages.getPostsLink());
    assertEquals(home + "/post.html", pages.getPostLink());
    assertEquals(home + "/store.html", pages.getStoreLink());
  }
}
