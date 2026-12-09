export const channelSQL = (alias = 't') => `CASE WHEN ${alias}.visitor_id='email-inbox' THEN 'email'
  WHEN EXISTS(SELECT 1 FROM chat_visitors v WHERE v.id=${alias}.visitor_id
    AND length(v.token_hash)=64 AND v.token_hash NOT GLOB '*[^a-f0-9]*') THEN 'chat' ELSE 'unknown' END`;

export async function messageChannel(db: D1Database, id: string) {
  return db.prepare(`SELECT ${channelSQL()} channel FROM chat_threads t WHERE t.id=?`).bind(id).first<string>('channel');
}
