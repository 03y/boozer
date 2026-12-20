package models

type User struct {
	User_id  int    `json:"user_id"`
	Username string `json:"username"`
	Password string `json:"password"` // hashed, never in clear
	Created  int    `json:"created"`  // unix timestamp
	Admin    bool   `json:"admin"`
}

type UserNoPw struct {
	User_id  int    `json:"user_id"`
	Username string `json:"username"`
	Created  int    `json:"created"` // unix timestamp
	Admin    bool   `json:"admin"`
}

type ChangePassword struct {
	OldPassword string `json:"old_password"`
	NewPassword string `json:"new_password"`
}

type Item struct {
	Item_id int     `json:"item_id"`
	User_id int     `json:"user_id"` // who added the item
	Name    string  `json:"name"`
	Units   float32 `json:"units"`
	Added   int     `json:"added"` // unix timestamp
	Rating  float64 `json:"avg_rating"`
}

// ItemPersonalised is the full item row plus ranking signals for the authenticated user.
// Sorting is performed on the client.
type ItemPersonalised struct {
	Item
	Global_consumption_count int  `json:"global_consumption_count"`
	User_last_consumed       *int `json:"user_last_consumed,omitempty"`
}

type Consumption struct {
	Consumption_id int      `json:"consumption_id"`
	User_id        int      `json:"user_id"`
	Item_id        int      `json:"item_id"`
	Time           int      `json:"time"`            // unix timestamp
	Price          *float32 `json:"price,omitempty"` // pointer as may be null
}

type NamedConsumption struct {
	Consumption_id int      `json:"consumption_id"`
	Item_id        int      `json:"item_id"`
	Name           string   `json:"name"`
	Units          float32  `json:"units"`
	Time           int      `json:"time"`            // unix timestamp
	Price          *float32 `json:"price,omitempty"` // pointer as may be null
}

// what the client sends to us
type ItemReportRequest struct {
	Name   string `json:"name"` // name of item
	Reason string `json:"reason"`
}

// what we store in the db
type ItemReport struct {
	Report_id int    `json:"report_id"`
	Item_id   int    `json:"item_id"`
	User_id   int    `json:"user_id"`
	Created   int    `json:"created"` // unix timestamp
	Reason    string `json:"reason"`
}

type LeaderboardUser struct {
	Consumed int    `json:"consumed"`
	Username string `json:"username"`
}

type LeaderboardUserUnits struct {
	Units    float32 `json:"units"`
	Username string  `json:"username"`
}

type LeaderboardItem struct {
	Consumed int `json:"consumed"`
	Item
}

type FeedConsumption struct {
	Username string `json:"username"`
	Name     string `json:"name"`
	Time     int    `json:"time"` // unix timestamp
}

type ConsumptionCount struct {
	Consumptions int `json:"consumptions"`
}

type UnitsCount struct {
	Units float64 `json:"units"`
}

type ItemCount struct {
	Items int `json:"items"`
}

type ErrorResponse struct {
	Error string `json:"error"`
}

type ConsumptionStats struct {
	Consumption_Count int `json:"consumption_count"`
	Percentile        int `json:"percentile"`
	Variety           int `json:"variety"`

	// Only present in recaps from 2026 on, and not for every user, so they are
	// left out of the response when missing rather than sent as 0.
	PreviousYearCount *int `json:"previous_year_count,omitempty"`
	YearDifference    *int `json:"year_difference,omitempty"` // % change on previous year
	VarietyPercentile *int `json:"variety_percentile,omitempty"`
}

type TopCategoryEntry struct {
	Category     string `json:"category"`
	Consumptions int    `json:"consumptions"`
}

type TopItemEntry struct {
	Item         string `json:"name"`
	Consumptions int    `json:"consumptions"`
}

type DaysStats struct {
	Monday    int `json:"Monday"`
	Tuesday   int `json:"Tuesday"`
	Wednesday int `json:"Wednesday"`
	Thursday  int `json:"Thursday"`
	Friday    int `json:"Friday"`
	Saturday  int `json:"Saturday"`
	Sunday    int `json:"Sunday"`
}

type WeeklyCount struct {
	WeekStart    string `json:"week_start"`
	Consumptions int    `json:"consumptions"`
}

type UserRecap struct {
	Consumptions  ConsumptionStats   `json:"consumptions"`
	Days          DaysStats          `json:"days"`
	TopItems      []TopItemEntry     `json:"top_items"`
	TopCategories []TopCategoryEntry `json:"categories"`
	WeeklyCounts  []WeeklyCount      `json:"weekly_counts"`
}

type ItemsStats struct {
	Count    int            `json:"count"`
	TopItems []TopItemEntry `json:"top_items"`
}

type UsersStats struct {
	Count int `json:"count"`
}

type GlobalConsumptionStats struct {
	Count int `json:"count"`

	// Only present in recaps from 2026 on.
	PreviousYearCount *int `json:"previous_year_count,omitempty"`
	YearDifference    *int `json:"year_difference,omitempty"` // % change on previous year
}

type GlobalRecap struct {
	Items        ItemsStats             `json:"items"`
	Users        UsersStats             `json:"users"`
	Consumptions GlobalConsumptionStats `json:"consumptions"`
	WeeklyCounts []WeeklyCount          `json:"weekly_counts"`
}

type PrivateLeaderboard struct {
	Leaderboard_Id int    `json:"leaderboard_id"`
	UserId         int    `json:"user_id"`
	Invite         string `json:"invite"`
	Created        int    `json:"created"`
}

// UserPrivateLeaderboardEntry is returned by GET /users/me/leaderboards (member's view of boards they belong to).
type UserPrivateLeaderboardEntry struct {
	PrivateLeaderboard
	OwnerUsername string `json:"owner_username"`
}

type LeaderboardMember struct {
	Membership_id  int `json:"membership_id"`
	Leaderboard_id int `json:"leaderboard_id"`
	UserId         int `json:"user_id"`
	Joined         int `json:"joined"`
}

type JoinPrivateLeaderboardRequest struct {
	InviteCode string `json:"invite_code"`
}

type ItemRating struct {
	Rating_id int `json:"rating_id"`
	User_id   int `json:"user_id"`
	Item_id   int `json:"item_id"`
	Rating    int `json:"rating"`
	Created   int `json:"created"`
}

type UserItemRating struct {
	Rating int `json:"rating"`
}

type FeedRating struct {
	Username string `json:"username"`
	Name     string `json:"name"`
	Rating   int    `json:"rating"`
	Created  int64  `json:"created"`
}

