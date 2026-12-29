CREATE TABLE IF NOT EXISTS proofs (
 digest TEXT PRIMARY KEY CHECK(length(digest)=64),
 cid TEXT NOT NULL,
 created_at TEXT NOT NULL
);
