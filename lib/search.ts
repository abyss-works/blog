export interface SearchPostItem {
  id: string;
  slug?: string;
  title: string;
  description: string;
  date: string;
  category?: string;
  tags: string[];
  readingMinutes?: number;
}

export interface SearchHeadingItem {
  id: string;
  text: string;
  depth: 2 | 3;
}

/** 대소문자 무시로 글을 검색하며 제목 일치 항목을 앞쪽에 배치한다. */
export function filterSearchPosts(
  posts: SearchPostItem[],
  query: string,
): SearchPostItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return posts;

  const titleMatches: SearchPostItem[] = [];
  const otherMatches: SearchPostItem[] = [];

  for (const post of posts) {
    const title = post.title.toLowerCase();
    if (title.includes(q)) {
      titleMatches.push(post);
      continue;
    }
    const haystack = [
      post.description,
      post.category ?? "",
      post.tags.join(" "),
    ]
      .join(" ")
      .toLowerCase();

    if (haystack.includes(q)) {
      otherMatches.push(post);
    }
  }

  return [...titleMatches, ...otherMatches];
}

/** 대소문자 무시로 현재 문서의 소제목 목록을 필터링한다. */
export function filterHeadings(
  headings: SearchHeadingItem[],
  query: string,
): SearchHeadingItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return headings;
  return headings.filter((heading) => heading.text.toLowerCase().includes(q));
}
