package models

import "time"

// SiteConfig stores JSON configuration documents keyed by section (e.g. "landing").
type SiteConfig struct {
	Key       string    `gorm:"primaryKey;size:64" json:"key"`
	Value     string    `gorm:"type:text;not null" json:"value"`
	UpdatedAt time.Time `json:"updatedAt"`
}
