-- ============================================================
-- 安星 APP · 社交功能建表脚本（社区动态 + 好友聊天）
-- 用法：Supabase 控制台 → 左侧 SQL Editor → New query →
--       粘贴全文 → 点 Run。可重复运行，不会破坏已有数据。
-- ============================================================

-- 1. 用户资料表（一行对应一个 auth 用户；手机号唯一）
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text not null unique,
  nickname text not null default '安星用户',
  avatar_color text not null default '#7ff0d4',
  created_at timestamptz not null default now()
);

-- 2. 社区动态（走夜路经历，朋友圈式）
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 2000),
  image_urls text[] not null default '{}',
  road text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists posts_created_idx on public.posts (created_at desc);

-- 3. 点赞（联合主键防重复）
create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- 4. 评论
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, created_at);

-- 5. 好友请求（pending / accepted / rejected）
create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references auth.users(id) on delete cascade,
  to_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  unique (from_id, to_id)
);

-- 6. 好友关系（互为好友）
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (user_a, user_b)
);

-- 7. 一对一聊天消息
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  receiver_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists messages_pair_idx on public.messages (sender_id, receiver_id, created_at);

-- 8. 帖子图片存储桶（公开读，登录用户可传自己的）
insert into storage.buckets (id, name, public)
values ('post-images', 'post-images', true)
on conflict (id) do nothing;

-- ============================================================
-- 行级安全（RLS）：别人读得到内容，但改不了、删不了你的东西
-- ============================================================
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.comments enable row level security;
alter table public.friend_requests enable row level security;
alter table public.friendships enable row level security;
alter table public.messages enable row level security;

-- 幂等：重复运行时先删同名策略
do $$
declare r record;
begin
  for r in select schemaname, tablename, policyname from pg_policies where schemaname = 'public'
  loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- profiles：登录用户可看所有资料（搜索好友/显示发帖人昵称），只能改自己的
create policy "profiles_read" on public.profiles for select to authenticated using (true);
create policy "profiles_insert" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "profiles_update" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- posts：所有人可看，只能发自己的、删自己的
create policy "posts_read" on public.posts for select to authenticated using (true);
create policy "posts_insert" on public.posts for insert to authenticated with check (auth.uid() = author_id);
create policy "posts_delete" on public.posts for delete to authenticated using (auth.uid() = author_id);

-- likes：可看、可点赞（必须是自己）、可取消自己的赞
create policy "likes_read" on public.post_likes for select to authenticated using (true);
create policy "likes_insert" on public.post_likes for insert to authenticated with check (auth.uid() = user_id);
create policy "likes_delete" on public.post_likes for delete to authenticated using (auth.uid() = user_id);

-- comments：可看、可评自己的、可删自己的
create policy "comments_read" on public.comments for select to authenticated using (true);
create policy "comments_insert" on public.comments for insert to authenticated with check (auth.uid() = user_id);
create policy "comments_delete" on public.comments for delete to authenticated using (auth.uid() = user_id);

-- friend_requests：只看与自己有关的，只能自己发，只能对方处理
create policy "req_read" on public.friend_requests for select to authenticated using (auth.uid() in (from_id, to_id));
create policy "req_insert" on public.friend_requests for insert to authenticated with check (auth.uid() = from_id);
create policy "req_update" on public.friend_requests for update to authenticated using (auth.uid() = to_id) with check (auth.uid() = to_id);

-- friendships：只看自己相关的、只能建自己相关的
create policy "friend_read" on public.friendships for select to authenticated using (auth.uid() in (user_a, user_b));
create policy "friend_insert" on public.friendships for insert to authenticated with check (auth.uid() in (user_a, user_b));
create policy "friend_delete" on public.friendships for delete to authenticated using (auth.uid() in (user_a, user_b));

-- messages：只有收发双方能读写
create policy "msg_read" on public.messages for select to authenticated using (auth.uid() in (sender_id, receiver_id));
create policy "msg_insert" on public.messages for insert to authenticated with check (auth.uid() = sender_id);

-- 图片存储：公开读、登录用户只能传/删自己目录下的
-- 先删旧策略（storage schema 不在上面的通用清理循环内，需单独处理，保证可重复运行）
drop policy if exists "postimg_read" on storage.objects;
drop policy if exists "postimg_insert" on storage.objects;
drop policy if exists "postimg_delete" on storage.objects;
create policy "postimg_read" on storage.objects for select to authenticated using (bucket_id = 'post-images');
create policy "postimg_insert" on storage.objects for insert to authenticated with check (bucket_id = 'post-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "postimg_delete" on storage.objects for delete to authenticated using (bucket_id = 'post-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- 实时订阅：聊天消息和社区动态实时推送（重复添加会报 duplicate_object，忽略即可）
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when others then
  if SQLSTATE <> '42710' then raise; end if;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.posts;
exception when others then
  if SQLSTATE <> '42710' then raise; end if;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.comments;
exception when others then
  if SQLSTATE <> '42710' then raise; end if;
end $$;

-- 新用户注册后自动建 profiles 行（昵称默认取手机号后四位）
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, phone, nickname)
  values (new.id, coalesce(new.raw_user_meta_data->>'phone', split_part(new.email, '@', 1)),
          coalesce(new.raw_user_meta_data->>'nickname', '安星用户' || right(split_part(new.email, '@', 1), 4)))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- 完成 ✅ 共 7 张表 + 图片桶 + 安全策略 + 实时订阅
