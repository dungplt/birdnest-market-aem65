package com.birdnest.market.aem.market.models;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.util.Map;
import org.apache.sling.api.wrappers.ValueMapDecorator;
import org.junit.jupiter.api.Test;

class PostListTest {

  @Test
  void hasTenPostsWithoutDialogValues() {
    PostList list = list(Map.of());

    assertEquals(5, list.getDesktopColumns());
    assertEquals(2, list.getDesktopRows());
    assertEquals(2, list.getMobileColumns());
    assertEquals(5, list.getMobileRows());
    assertPosts(10, 10, 10, list);
  }

  @Test
  void loadsEnoughPostsForDesktopAndMobile() {
    assertPosts(12, 3, 12, list(Map.of("desktopColumns", 4L, "desktopRows", 3L,
        "mobileColumns", 1L, "mobileRows", 3L)));
    assertPosts(2, 6, 6, list(Map.of("desktopColumns", 2L, "desktopRows", 1L,
        "mobileColumns", 2L, "mobileRows", 3L)));
  }

  @Test
  void hasTheSamePageSizeOnEachDevice() {
    assertPosts(20, 20, 20, list(Map.of("showTools", true, "desktopRows", 4L, "mobileRows", 16L)));
  }

  @Test
  void usesTheNumberOfPostsInACarousel() {
    assertPosts(12, 12, 12, list(Map.of("display", "carousel", "limit", 12L)));
  }

  @Test
  void keepsWrongValuesInsideTheLimits() {
    assertPosts(48, 1, 48, list(Map.of("desktopColumns", 99L, "desktopRows", 99L,
        "mobileColumns", 0L, "mobileRows", -1L)));
    assertPosts(50, 50, 50, list(Map.of("display", "carousel", "limit", 99L)));
  }

  @Test
  void joinsTheTagsWithoutEmptyFields() {
    assertEquals("", list(Map.of()).getTags());
    assertEquals("GIFT", list(Map.of("tagCodes", "GIFT")).getTags());
    assertEquals("FEATURED,GIFT",
        list(Map.of("tagCodes", new String[] {" FEATURED", "", "GIFT "})).getTags());
  }

  @Test
  void addsTheExtensionOnlyToAPagePath() {
    assertNull(list(Map.of()).getButtonLink());
    assertNull(list(Map.of("buttonLink", " ")).getButtonLink());
    assertEquals("/content/site/en.html", link("/content/site/en"));
    assertEquals("/content/site/en.html?q=x", link("/content/site/en.html?q=x"));
    assertEquals("https://example.test/a", link("https://example.test/a"));
  }

  private static String link(String value) {
    return list(Map.of("buttonLink", value)).getButtonLink();
  }

  private static PostList list(Map<String, Object> dialog) {
    return new PostList(new ValueMapDecorator(dialog));
  }

  private static void assertPosts(long desktop, long mobile, long size, PostList list) {
    assertEquals(desktop, list.getDesktopPosts());
    assertEquals(mobile, list.getMobilePosts());
    assertEquals(size, list.getSize());
  }
}
