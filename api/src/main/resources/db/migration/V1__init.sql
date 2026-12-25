CREATE TABLE users (
                       id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                       email         text NOT NULL,
                       display_name  text NOT NULL,
                       password_hash text NOT NULL,
                       created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_lower_key ON users (lower(email));

CREATE TABLE boards (
                        id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                        owner_id   uuid NOT NULL REFERENCES users (id),
                        title      text NOT NULL,
                        created_at timestamptz NOT NULL DEFAULT now(),
                        updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE board_members (
                               board_id  uuid NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
                               user_id   uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
                               role      text NOT NULL CHECK (role IN ('OWNER', 'EDITOR', 'VIEWER')),
                               joined_at timestamptz NOT NULL DEFAULT now(),
                               PRIMARY KEY (board_id, user_id)
);
CREATE INDEX board_members_user_idx ON board_members (user_id);
CREATE UNIQUE INDEX board_members_one_owner_idx ON board_members (board_id) WHERE role = 'OWNER';

CREATE TABLE share_links (
                             id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
                             board_id   uuid NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
                             role       text NOT NULL CHECK (role IN ('EDITOR', 'VIEWER')),
                             token      text NOT NULL UNIQUE,
                             expires_at timestamptz
);
CREATE INDEX share_links_board_idx ON share_links (board_id);

CREATE TABLE board_snapshots (
                                 board_id   uuid PRIMARY KEY REFERENCES boards (id) ON DELETE CASCADE,
                                 ydoc_state bytea NOT NULL,
                                 updated_at timestamptz NOT NULL DEFAULT now()
);