-- Phase 3: documents, their chunks, and the file storage bucket.
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.

-- pgvector stores the embeddings (lists of 384 numbers from gte-small).
create extension if not exists vector with schema extensions;

-- One row per uploaded PDF.
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  file_name text not null,            -- "Harbor Lane - Fees and Pricing.pdf"
  title text,                         -- "Fees & Pricing", read from the PDF
  storage_path text not null,         -- "<user id>/<document id>.pdf" in the documents bucket
  size_bytes integer not null,
  page_count integer,
  chunk_count integer,
  status text not null default 'processing'
    check (status in ('processing', 'ready', 'failed')),
  error text,                         -- why processing failed, shown to the user
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()  -- when processing last started
);

create index documents_user_id_idx on public.documents (user_id, created_at desc);

-- One row per chunk: a section of a document plus its embedding.
create table public.chunks (
  id bigint generated always as identity primary key,
  document_id uuid not null references public.documents on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  position integer not null,          -- order inside the document
  section text not null,              -- "Fees & Pricing > 4. Pet Fees"
  content text not null,              -- section path + text, what the chat reads
  embedding extensions.vector(384) not null
);

create index chunks_document_id_idx on public.chunks (document_id);
create index chunks_user_id_idx on public.chunks (user_id);
-- Fast similarity search for the chat (Phase 4).
create index chunks_embedding_idx on public.chunks
  using hnsw (embedding extensions.vector_cosine_ops);

-- Let logged-in users reach these tables through the API (new Supabase projects
-- don't do this automatically). Visitors who aren't logged in (anon) get nothing.
grant select, insert, update, delete on public.documents to authenticated;
grant select, insert, delete on public.chunks to authenticated;

-- Row Level Security: every user can only see and change their own rows.
alter table public.documents enable row level security;
alter table public.chunks enable row level security;

create policy "Users read own documents" on public.documents
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add own documents" on public.documents
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own documents" on public.documents
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users delete own documents" on public.documents
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users read own chunks" on public.chunks
  for select to authenticated using ((select auth.uid()) = user_id);
-- A chunk can only be added to one of your own documents.
create policy "Users add chunks to own documents" on public.chunks
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.documents d
      where d.id = document_id and d.user_id = (select auth.uid())
    )
  );
create policy "Users delete own chunks" on public.chunks
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Storage: a private bucket for the PDFs, max 4 MB each, PDFs only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 4194304, array['application/pdf']);

-- Files live in a folder named after the user's id: "<user id>/<document id>.pdf".
-- Users can only reach files in their own folder.
create policy "Users read own files" on storage.objects
  for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users upload own files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete own files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
