import { describe, expect, it } from 'vitest';
import {
  EXIT_DOUBLE_BACK_WINDOW_MS,
  resolveMobileBackAction,
} from '../src/hooks/useMobileBackNavigation';

describe('resolveMobileBackAction (3-level mobile Back behavior)', () => {
  it('Level 1: closes the active modal first without leaving the current section', () => {
    const res = resolveMobileBackAction({
      hasOpenModal: true,
      activeSection: 'radio',
      previousSections: ['welcome'],
      nowMs: 10000,
      lastExitAttemptMs: 0,
    });
    expect(res).toEqual({ type: 'close_modal' });
  });

  it('Level 2: returns to the previous section step-by-step and defaults to welcome', () => {
    const step1 = resolveMobileBackAction({
      hasOpenModal: false,
      activeSection: 'recorded',
      previousSections: ['welcome', 'radio'],
      nowMs: 10000,
      lastExitAttemptMs: 0,
    });
    expect(step1).toEqual({
      type: 'navigate_section',
      targetSection: 'radio',
      nextHistory: ['welcome'],
    });

    const step2 = resolveMobileBackAction({
      hasOpenModal: false,
      activeSection: 'radio',
      previousSections: ['welcome'],
      nowMs: 11000,
      lastExitAttemptMs: 0,
    });
    expect(step2).toEqual({
      type: 'navigate_section',
      targetSection: 'welcome',
      nextHistory: [],
    });

    const deepLinkFallback = resolveMobileBackAction({
      hasOpenModal: false,
      activeSection: 'radio',
      previousSections: [],
      nowMs: 12000,
      lastExitAttemptMs: 0,
    });
    expect(deepLinkFallback).toEqual({
      type: 'navigate_section',
      targetSection: 'welcome',
      nextHistory: [],
    });
  });

  it('Level 3: requires double-pressing Back within 2.5s on welcome hub to exit', () => {
    const firstBack = resolveMobileBackAction({
      hasOpenModal: false,
      activeSection: 'welcome',
      previousSections: [],
      nowMs: 20000,
      lastExitAttemptMs: 0,
    });
    expect(firstBack).toEqual({
      type: 'prompt_exit',
      nextLastExitAttemptMs: 20000,
    });

    const secondBackInWindow = resolveMobileBackAction({
      hasOpenModal: false,
      activeSection: 'welcome',
      previousSections: [],
      nowMs: 20000 + EXIT_DOUBLE_BACK_WINDOW_MS - 300,
      lastExitAttemptMs: 20000,
    });
    expect(secondBackInWindow).toEqual({ type: 'allow_exit' });

    const secondBackAfterTimeout = resolveMobileBackAction({
      hasOpenModal: false,
      activeSection: 'welcome',
      previousSections: [],
      nowMs: 20000 + EXIT_DOUBLE_BACK_WINDOW_MS + 500,
      lastExitAttemptMs: 20000,
    });
    expect(secondBackAfterTimeout).toEqual({
      type: 'prompt_exit',
      nextLastExitAttemptMs: 20000 + EXIT_DOUBLE_BACK_WINDOW_MS + 500,
    });
  });
});
