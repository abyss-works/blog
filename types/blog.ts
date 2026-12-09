export type PostStatusValue = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface BlogMeta {
  title: string;
  description: string;
  date: string;
  updatedAt?: string;
  tags: string[];
  category?: string;
  readingMinutes?: number;
}

export interface BlogPost extends BlogMeta {
  id: string;
  slug?: string;
  content?: string;
}

export interface AdminPostMeta {
  id: string;
  slug?: string;
  title: string;
  description: string;
  date: string | null;
  tags: string[];
  category?: string;
  readingMinutes?: number;
  status: PostStatusValue;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPostDetail extends AdminPostMeta {
  content: string;
}

/** 태그·카테고리 이름과 글 수 */
export interface Count {
  name: string;
  count: number;
}
