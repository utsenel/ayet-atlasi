"""Small ridge logistic regression (Newton steps), enough for a dozen features. No external package."""

from __future__ import annotations

from typing import NamedTuple

import numpy as np


class Fit(NamedTuple):
    coef: np.ndarray  # on the original scale of the columns
    intercept: float
    error: np.ndarray  # standard error of coef


def sigmoid(x: np.ndarray) -> np.ndarray:
    return 1 / (1 + np.exp(-np.clip(x, -30, 30)))


def fit(x: np.ndarray, y: np.ndarray, ridge: float = 1.0, steps: int = 30) -> Fit:
    mean, sd = x.mean(0), x.std(0) + 1e-9
    z = np.hstack([np.ones((len(x), 1)), (x - mean) / sd])
    penalty = ridge * np.eye(z.shape[1])
    penalty[0, 0] = 0
    w = np.zeros(z.shape[1])
    for _ in range(steps):
        p = sigmoid(z @ w)
        h = (z * (p * (1 - p))[:, None]).T @ z + penalty
        w += np.linalg.solve(h, z.T @ (y - p) - penalty @ w)
    coef = w[1:] / sd
    return Fit(coef, float(w[0] - (mean * coef).sum()), np.sqrt(np.diag(np.linalg.inv(h)))[1:] / sd)


def predict(model: Fit, x: np.ndarray) -> np.ndarray:
    return sigmoid(model.intercept + x @ model.coef)


def auc(y: np.ndarray, p: np.ndarray) -> float:
    rank = np.argsort(np.argsort(p))
    pos = int(y.sum())
    return float((rank[y == 1].sum() - pos * (pos - 1) / 2) / (pos * (len(y) - pos)))
