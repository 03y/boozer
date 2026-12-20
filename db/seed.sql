CREATE DATABASE boozer;

\c boozer

CREATE TABLE users(
    user_id     SERIAL          PRIMARY KEY,
    username    VARCHAR(20)     NOT NULL    UNIQUE,
    password    VARCHAR         NOT NULL,
    created     INT             NOT NULL,
    recap_2025  JSONB,
    recap_2026  JSONB,
    admin       BOOLEAN         NOT NULL    DEFAULT FALSE
);

CREATE TABLE items(
    item_id     SERIAL          PRIMARY KEY,
    user_id     SERIAL          REFERENCES users,
    name        VARCHAR(40)     NOT NULL    UNIQUE,
    units       FLOAT           NOT NULL,
    added       INT             NOT NULL
);

CREATE TABLE consumptions(
    consumption_id  SERIAL      PRIMARY KEY,
    item_id         INT         REFERENCES items,
    user_id         SERIAL      REFERENCES users,
    time            INT         NOT NULL,
    price           FLOAT       NULL
);

CREATE TYPE reason_type AS ENUM ('name', 'units', 'duplicate', 'other');

CREATE TABLE item_reports(
    report_id   SERIAL          PRIMARY KEY,
    item_id     SERIAL          REFERENCES ITEMS,
    user_id     SERIAL          REFERENCES USERS,
    reason      reason_type     NOT NULL,
    created     INT             NOT NULL
);

CREATE TABLE global_recaps(
    year        INT         PRIMARY KEY,
    recap       JSONB       NOT NULL
);

CREATE TABLE private_leaderboards(
    leaderboard_id  SERIAL          PRIMARY KEY,
    user_id         SERIAL          REFERENCES USERS,
    invite          VARCHAR(20)     NOT NULL,
    created         INT             NOT NULL
);

CREATE TABLE leaderboard_members(
    membership_id   SERIAL      PRIMARY KEY,
    leaderboard_id  SERIAL      REFERENCES PRIVATE_LEADERBOARDS,
    user_id         SERIAL      REFERENCES USERS,
    joined_at       INT         NOT NULL
);

CREATE TABLE item_ratings(
    rating_id   SERIAL      PRIMARY KEY,
    user_id     INT         NOT NULL REFERENCES users,
    item_id     INT         NOT NULL REFERENCES items,
    rating      INT         NOT NULL CHECK (rating >= 1 AND rating <= 5),
    created     INT         NOT NULL,
    UNIQUE (user_id, item_id)
);
