package main

import (
	"fmt"
	"sync"
)

type Job struct {
	ID    int
	Input int
}

type Result struct {
	Job    Job
	Output int
}

func worker(jobs <-chan Job, results chan<- Result, wg *sync.WaitGroup) {
	defer wg.Done()
	for job := range jobs {
		results <- Result{Job: job, Output: job.Input * job.Input}
	}
}

func WorkerPool(numWorkers int, jobList []Job) []Result {
	jobs := make(chan Job, len(jobList))
	results := make(chan Result, len(jobList))

	var wg sync.WaitGroup
	for i := 0; i < numWorkers; i++ {
		wg.Add(1)
		go worker(jobs, results, &wg)
	}

	for _, job := range jobList {
		jobs <- job
	}
	close(jobs)

	go func() {
		wg.Wait()
		close(results)
	}()

	var output []Result
	for result := range results {
		output = append(output, result)
	}
	return output
}

func main() {
	jobs := make([]Job, 8)
	for i := range jobs {
		jobs[i] = Job{ID: i, Input: i + 1}
	}
	for _, r := range WorkerPool(4, jobs) {
		fmt.Printf("Job %d: %d^2 = %d\n", r.Job.ID, r.Job.Input, r.Output)
	}
}
