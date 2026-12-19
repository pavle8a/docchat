-- Phase 4: find the chunks whose meaning is closest to a question.
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.

-- Given the embedding of a question, returns the closest chunks from the
-- user's ready documents, most similar first.
-- "security invoker" means it runs as the logged-in user, so Row Level
-- Security still applies: a user can only ever find their own chunks.
create or replace function public.match_chunks(
  query_embedding extensions.vector(384),
  match_count integer default 8
)
returns table (
  id bigint,
  document_id uuid,
  file_name text,
  section text,
  content text,
  similarity double precision
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    c.id,
    c.document_id,
    d.file_name,
    c.section,
    c.content,
    -- <=> is cosine distance (0 = same meaning); similarity = 1 - distance.
    1 - (c.embedding operator(extensions.<=>) query_embedding) as similarity
  from public.chunks c
  join public.documents d on d.id = c.document_id
  where d.status = 'ready'
  order by c.embedding operator(extensions.<=>) query_embedding
  limit least(match_count, 20);
$$;

-- Only logged-in users may call it (visitors who aren't logged in get nothing).
revoke execute on function public.match_chunks from public, anon;
grant execute on function public.match_chunks to authenticated;
