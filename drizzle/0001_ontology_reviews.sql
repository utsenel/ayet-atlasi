CREATE TABLE IF NOT EXISTS ontology_review_streams (
  owner_id TEXT NOT NULL,
  snapshot_id TEXT NOT NULL,
  arabic_source_hash TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (owner_id, snapshot_id)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS ontology_review_events (
  owner_id TEXT NOT NULL,
  snapshot_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0),
  claim_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('accept', 'reject', 'flag', 'reset', 'propose')),
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (owner_id, snapshot_id, revision),
  UNIQUE (owner_id, snapshot_id, event_id),
  FOREIGN KEY (owner_id, snapshot_id)
    REFERENCES ontology_review_streams(owner_id, snapshot_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS ontology_review_events_claim
  ON ontology_review_events(owner_id, snapshot_id, claim_id, revision);
