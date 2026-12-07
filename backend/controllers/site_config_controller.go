package controllers

import (
	"encoding/json"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/ifeanyireed/carplug_ng/backend/config"
	"github.com/ifeanyireed/carplug_ng/backend/models"
)

const landingConfigKey = "landing"

// GetLandingConfig returns the public landing page & footer configuration JSON.
func GetLandingConfig(c *gin.Context) {
	db := config.GetDB()
	var cfg models.SiteConfig
	if err := db.First(&cfg, "key = ?", landingConfigKey).Error; err != nil {
		c.JSON(http.StatusOK, gin.H{"status": "success", "data": gin.H{}})
		return
	}

	var parsed map[string]interface{}
	if err := json.Unmarshal([]byte(cfg.Value), &parsed); err != nil {
		c.JSON(http.StatusOK, gin.H{"status": "success", "data": gin.H{}})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status":    "success",
		"data":      parsed,
		"updatedAt": cfg.UpdatedAt,
	})
}

// UpdateLandingConfig upserts the landing page & footer configuration (Admin only).
func UpdateLandingConfig(c *gin.Context) {
	var payload map[string]interface{}
	if err := c.ShouldBindJSON(&payload); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid JSON configuration payload: " + err.Error()})
		return
	}

	rawBytes, err := json.Marshal(payload)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Failed to serialize configuration"})
		return
	}

	db := config.GetDB()
	cfg := models.SiteConfig{
		Key:       landingConfigKey,
		Value:     string(rawBytes),
		UpdatedAt: time.Now(),
	}

	if err := db.Save(&cfg).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save landing configuration: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status":    "success",
		"message":   "Landing page & footer configuration saved",
		"data":      payload,
		"updatedAt": cfg.UpdatedAt,
	})
}
