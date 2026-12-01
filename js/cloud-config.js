/**
 * cloud-config.js
 * Credenciais PÚBLICAS do seu projeto Supabase (a "anon key" foi feita para ficar no front-end;
 * quem protege os dados é o login + as regras de segurança do arquivo supabase/setup.sql).
 *
 * Preencha os dois valores abaixo (Supabase > Project Settings > API).
 * Enquanto estiverem vazios, o site funciona só com armazenamento local, como antes.
 */
window.CLOUD_CONFIG = {
  SUPABASE_URL: 'https://ndbyefblslmgovdciimi.supabase.co',        // ex.: 'https://abcdefgh.supabase.co'
  SUPABASE_ANON_KEY: 'sb_publishable_jC2_R49e46MhO-ZiEJCKRg_2w-FS5Bz',   // ex.: 'eyJhbGciOi...' (chave "anon" / "publishable")
};
