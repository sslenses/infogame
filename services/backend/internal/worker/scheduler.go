package worker

import (
	"context"
	"log/slog"

	"github.com/robfig/cron/v3"
)

type Runner interface {
	Run(ctx context.Context) error
}

type Scheduler struct {
	cron    *cron.Cron
	runners []Runner
}

func NewScheduler(runners []Runner, cronSchedule string) (*Scheduler, error) {
	c := cron.New(cron.WithSeconds())
	
	schedule := "0 " + cronSchedule

	s := &Scheduler{
		cron:    c,
		runners: runners,
	}

	_, err := c.AddFunc(schedule, func() {
		for _, runner := range runners {
			err := runner.Run(context.Background())
			if err != nil {
				slog.Error("Cron pipeline run failed", "error", err)
			}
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

	slog.Info("Running pipelines on startup")
	for _, runner := range s.runners {
		err := runner.Run(ctx)
		if err != nil {
			slog.Error("Startup pipeline run failed", "error", err)
		}
	}

	<-ctx.Done()
	slog.Info("Context cancelled, stopping scheduler")
	s.Stop()
}

func (s *Scheduler) Stop() {
	s.cron.Stop()
	slog.Info("Scheduler stopped")
}
