import type { EditorContextPayload } from '@aery/backend/types';
import { beforeEach, describe, expect, it } from 'vitest';
import { useContextScope } from '../hooks/use-context-scope';
import { useEditorStore } from '../hooks/use-editor-store';
import { buildContext } from './build-context';

describe('buildContext', () => {
  beforeEach(() => {
    // Reset stores before each test
    useContextScope.setState({ contextScope: 'current' });
    useEditorStore.setState({
      activeTab: 'build',
      selectedQuestionId: null,
      selectedWelcome: false,
    });
  });

  describe('when scope is "entire"', () => {
    it('should return { scope: "all" }', () => {
      useContextScope.setState({ contextScope: 'entire' });

      const result = buildContext();

      expect(result).toEqual({ scope: 'all' });
    });

    it('should ignore tab and selection state', () => {
      useContextScope.setState({ contextScope: 'entire' });
      useEditorStore.setState({
        activeTab: 'build',
        selectedQuestionId: 'q123',
        selectedWelcome: true,
      });

      const result = buildContext();

      expect(result).toEqual({ scope: 'all' });
    });
  });

  describe('when scope is "current" and tab is "build" or "design"', () => {
    it('should return { scope: "welcome" } when welcome is selected', () => {
      useContextScope.setState({ contextScope: 'current' });
      useEditorStore.setState({
        activeTab: 'build',
        selectedWelcome: true,
        selectedQuestionId: null,
      });

      const result = buildContext();

      expect(result).toEqual({ scope: 'welcome' });
    });

    it('should return { scope: "question", questionId } when question is selected in build tab', () => {
      useContextScope.setState({ contextScope: 'current' });
      useEditorStore.setState({
        activeTab: 'build',
        selectedQuestionId: 'q123',
        selectedWelcome: false,
      });

      const result = buildContext();

      expect(result).toEqual({ scope: 'question', questionId: 'q123' });
    });

    it('should return { scope: "question", questionId } when question is selected in design tab', () => {
      useContextScope.setState({ contextScope: 'current' });
      useEditorStore.setState({
        activeTab: 'design',
        selectedQuestionId: 'q456',
        selectedWelcome: false,
      });

      const result = buildContext();

      expect(result).toEqual({ scope: 'question', questionId: 'q456' });
    });

    it('should prioritize welcome over questionId if both are set', () => {
      useContextScope.setState({ contextScope: 'current' });
      useEditorStore.setState({
        activeTab: 'build',
        selectedWelcome: true,
        selectedQuestionId: 'q123',
      });

      const result = buildContext();

      expect(result).toEqual({ scope: 'welcome' });
    });
  });

  describe('when scope is "current" and tab is "results"', () => {
    it('should return { scope: "results" }', () => {
      useContextScope.setState({ contextScope: 'current' });
      useEditorStore.setState({
        activeTab: 'results',
        selectedQuestionId: null,
        selectedWelcome: false,
      });

      const result = buildContext();

      expect(result).toEqual({ scope: 'results' });
    });

    it('should ignore questionId and welcome when in results tab', () => {
      useContextScope.setState({ contextScope: 'current' });
      useEditorStore.setState({
        activeTab: 'results',
        selectedQuestionId: 'q123',
        selectedWelcome: true,
      });

      const result = buildContext();

      expect(result).toEqual({ scope: 'results' });
    });
  });

  describe('when scope is "current" and tab is "leads"', () => {
    it('should return { scope: "leads" }', () => {
      useContextScope.setState({ contextScope: 'current' });
      useEditorStore.setState({
        activeTab: 'leads',
        selectedQuestionId: null,
        selectedWelcome: false,
      });

      const result = buildContext();

      expect(result).toEqual({ scope: 'leads' });
    });

    it('should ignore questionId and welcome when in leads tab', () => {
      useContextScope.setState({ contextScope: 'current' });
      useEditorStore.setState({
        activeTab: 'leads',
        selectedQuestionId: 'q123',
        selectedWelcome: true,
      });

      const result = buildContext();

      expect(result).toEqual({ scope: 'leads' });
    });
  });

  describe('fallback behavior', () => {
    it('should fallback to { scope: "all" } when nothing is selected in build tab', () => {
      useContextScope.setState({ contextScope: 'current' });
      useEditorStore.setState({
        activeTab: 'build',
        selectedQuestionId: null,
        selectedWelcome: false,
      });

      const result = buildContext();

      expect(result).toEqual({ scope: 'all' });
    });

    it('should fallback to { scope: "all" } when nothing is selected in design tab', () => {
      useContextScope.setState({ contextScope: 'current' });
      useEditorStore.setState({
        activeTab: 'design',
        selectedQuestionId: null,
        selectedWelcome: false,
      });

      const result = buildContext();

      expect(result).toEqual({ scope: 'all' });
    });
  });

  describe('type safety', () => {
    it('should return a valid EditorContextPayload discriminated union', () => {
      const testCases: Array<{
        setup: () => void;
        expected: EditorContextPayload;
      }> = [
        {
          setup: () => {
            useContextScope.setState({ contextScope: 'entire' });
          },
          expected: { scope: 'all' },
        },
        {
          setup: () => {
            useContextScope.setState({ contextScope: 'current' });
            useEditorStore.setState({
              activeTab: 'build',
              selectedQuestionId: 'q1',
              selectedWelcome: false,
            });
          },
          expected: { scope: 'question', questionId: 'q1' },
        },
        {
          setup: () => {
            useContextScope.setState({ contextScope: 'current' });
            useEditorStore.setState({
              activeTab: 'build',
              selectedWelcome: true,
              selectedQuestionId: null,
            });
          },
          expected: { scope: 'welcome' },
        },
        {
          setup: () => {
            useContextScope.setState({ contextScope: 'current' });
            useEditorStore.setState({
              activeTab: 'results',
              selectedQuestionId: null,
              selectedWelcome: false,
            });
          },
          expected: { scope: 'results' },
        },
        {
          setup: () => {
            useContextScope.setState({ contextScope: 'current' });
            useEditorStore.setState({
              activeTab: 'leads',
              selectedQuestionId: null,
              selectedWelcome: false,
            });
          },
          expected: { scope: 'leads' },
        },
      ];

      for (const testCase of testCases) {
        testCase.setup();
        const result = buildContext();
        expect(result).toEqual(testCase.expected);
      }
    });
  });
});
