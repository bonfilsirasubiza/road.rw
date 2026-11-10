package com.roadnet.support;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/**
 * Runs a task on several threads that are released at the same instant, to
 * expose lost updates, double-spends and other races around a shared resource
 * (a wallet balance, an allowance counter, a status transition).
 */
public final class Concurrency {

    private Concurrency() {
    }

    /**
     * Releases {@code threads} copies of {@code task} simultaneously and waits
     * for all of them, then returns the throwables the tasks raised (empty means
     * every task completed normally). Tasks run outside any calling transaction.
     */
    public static List<Throwable> runConcurrently(int threads, Runnable task) throws InterruptedException {
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        CountDownLatch done = new CountDownLatch(threads);
        List<Throwable> errors = new CopyOnWriteArrayList<>();
        try {
            for (int i = 0; i < threads; i++) {
                pool.submit(() -> {
                    try {
                        start.await();
                        task.run();
                    } catch (Throwable t) {
                        errors.add(t);
                    } finally {
                        done.countDown();
                    }
                });
            }
            start.countDown();
            if (!done.await(60, TimeUnit.SECONDS)) {
                throw new IllegalStateException("concurrent tasks did not finish within 60s");
            }
        } finally {
            pool.shutdownNow();
        }
        return errors;
    }
}
