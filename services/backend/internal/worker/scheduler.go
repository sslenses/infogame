package worker

import (
	"context"
	"log/slog"

	"github.com/robfig/cron/v3"
)

type Scheduler struct {
	cron     *cron.Cron
	pipeline *Pipeline
}

func NewScheduler(pipeline *Pipeline, cronSchedule string) (*Scheduler, error) {
	c := cron.New(cron.WithSeconds())
	
	schedule := "0 " + cronSchedule

	s := &Scheduler{
		cron:     c,
		pipeline: pipeline,
	}

	_, err := c.AddFunc(schedule, func() {
		// Run pipeline in background since AddFunc isn't context-aware
		// We'll pass a background context to Pipeline for now, 
		// but ideally cron should stop when Start finishes.
		err := pipeline.Run(context.Background())
		if err != nil {
			slog.Error("Cron pipeline run failed", "error", err)
		}
	})
	
	if err != nil {
		return nil, err
	}

	return s, nil
}

func (s *Scheduler) Start(ctx context.Context) {
	slog.Info("Scheduler starting")
	s.cron.Start()

	slog.Info("Running pipeline on startup")
	err := s.pipeline.Run(ctx)
	if err != nil {
		slog.Error("Startup pipeline run failed", "error", err)
	}

	<-ctx.Done()
	slog.Info("Context cancelled, stopping scheduler")
	s.Stop()
}

func (s *Scheduler) Stop() {
	s.cron.Stop()
	slog.Info("Scheduler stopped")
}
