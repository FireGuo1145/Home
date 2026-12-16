export interface FriendLink {
  name: string
  description: string
  url: string
  avatar?: string
  /** RSS / Atom 订阅地址；没有就忽略，不参与朋友圈聚合 */
  rss?: string
}

export declare const friendLinks: FriendLink[]
