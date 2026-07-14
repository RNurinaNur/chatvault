/**
 * useChatArchive.js
 * Central hook managing the lifecycle of a loaded chat archive:
 * - ZIP reading and validation
 * - Text parsing
 * - Media matching
 * - Identity selection
 */

import { useState, useCallback, useRef } from 'react';
import { loadArchive, readTextEntry } from '../utils/zipReader.js';
import { parseChatText, applyIdentity } from '../utils/chatParser.js';
import { matchMediaToMessages as matchMedia } from '../utils/mediaMatcher.js';
import { revokeAllObjectUrls } from '../utils/mediaMatcher.js';
import { SAMPLE_CHAT } from '../utils/sampleData.js';

export function useChatArchive() {
  const [state, setState] = useState({
    phase: 'upload',  // 'upload' | 'loading' | 'select_file' | 'date_format' | 'identity' | 'chat' | 'error'
    error: null,
    loadingStage: '',
    loadingProgress: 0,

    // Archive data
    textFiles: [],
    selectedTextFile: null,
    mediaMap: null,
    urlMap: null,
    archiveStats: null,
    zipFileName: '',

    // Parsed data
    rawMessages: [],
    messages: [],
    participants: [],
    dateFormat: null,
    needsDateFormatSelection: false,
    selectedIdentity: null,
    chatName: '',
    isSample: false,
  });

  const urlMapRef = useRef(null);

  /**
   * Clean up all object URLs from a previous session.
   */
  const cleanupUrls = useCallback(() => {
    if (urlMapRef.current) {
      revokeAllObjectUrls(urlMapRef.current);
      urlMapRef.current = null;
    }
  }, []);

  /**
   * Main entry point: load a ZIP file.
   */
  const loadZip = useCallback(async (file) => {
    cleanupUrls();

    setState(prev => ({
      ...prev,
      phase: 'loading',
      error: null,
      loadingStage: 'Reading archive…',
      loadingProgress: 0,
      isSample: false,
      zipFileName: file.name,
    }));

    try {
      const { textFiles, mediaMap, urlMap, stats } = await loadArchive(file, ({ stage, progress }) => {
        const stageLabels = {
          reading: 'Reading archive…',
          classifying: 'Identifying files…',
          building_media_map: 'Indexing media…',
          creating_urls: 'Preparing media…',
          done: 'Done!',
        };
        setState(prev => ({
          ...prev,
          loadingStage: stageLabels[stage] || stage,
          loadingProgress: progress,
        }));
      });

      urlMapRef.current = urlMap;

      // If only one text file, auto-select it
      if (textFiles.length === 1) {
        await processTextFile(textFiles[0], mediaMap, stats, file.name);
      } else {
        setState(prev => ({
          ...prev,
          phase: 'select_file',
          textFiles,
          mediaMap,
          archiveStats: stats,
        }));
      }
    } catch (err) {
      setState(prev => ({
        ...prev,
        phase: 'error',
        error: err.message || 'An unexpected error occurred.',
      }));
    }
  }, [cleanupUrls]);

  /**
   * Process a selected text file.
   */
  const processTextFile = useCallback(async (textFile, mediaMap, stats, zipFileName) => {
    setState(prev => ({
      ...prev,
      loadingStage: 'Parsing messages…',
      loadingProgress: 80,
    }));

    try {
      const rawText = await readTextEntry(textFile.entry);

      if (!rawText || rawText.trim().length === 0) {
        throw new Error('The chat file appears to be empty.');
      }

      const { messages, participants, dateFormat, needsDateFormatSelection } =
        parseChatText(rawText);

      if (messages.length === 0) {
        throw new Error(
          'No messages could be found in this file. Make sure you exported a WhatsApp chat correctly.'
        );
      }

      if (participants.length === 0) {
        throw new Error('Could not detect any participants in this chat.');
      }

      // Match media files to messages
      const matchedMessages = matchMedia(messages, mediaMap || new Map());

      // Derive chat name from filename
      const chatName = deriveChatName(textFile.filename || zipFileName || 'Chat');

      setState(prev => ({
        ...prev,
        phase: needsDateFormatSelection ? 'date_format' : 'identity',
        rawMessages: matchedMessages,
        messages: matchedMessages,
        participants,
        dateFormat,
        needsDateFormatSelection,
        selectedTextFile: textFile,
        mediaMap: mediaMap || prev.mediaMap,
        archiveStats: stats || prev.archiveStats,
        zipFileName: zipFileName || prev.zipFileName,
        chatName,
        loadingProgress: 100,
      }));
    } catch (err) {
      setState(prev => ({
        ...prev,
        phase: 'error',
        error: err.message || 'Failed to parse the chat file.',
      }));
    }
  }, []);

  /**
   * User selected a text file from the list.
   */
  const selectTextFile = useCallback(async (textFile) => {
    setState(prev => ({
      ...prev,
      phase: 'loading',
      loadingStage: 'Parsing messages…',
    }));
    await processTextFile(textFile, state.mediaMap, state.archiveStats, state.zipFileName);
  }, [state.mediaMap, state.archiveStats, state.zipFileName, processTextFile]);

  /**
   * User provided the date format.
   */
  const confirmDateFormat = useCallback((dateFormat) => {
    setState(prev => {
      // Re-parse with the confirmed format would need original text.
      // For now, just proceed with what we have (the format was a fallback).
      return {
        ...prev,
        dateFormat,
        needsDateFormatSelection: false,
        phase: 'identity',
      };
    });
  }, []);

  /**
   * User selected their identity.
   */
  const selectIdentity = useCallback((identity) => {
    setState(prev => {
      const messages = applyIdentity(prev.rawMessages, identity);
      return {
        ...prev,
        selectedIdentity: identity,
        messages,
        phase: 'chat',
      };
    });
  }, []);

  /**
   * Change identity from within the chat.
   */
  const changeIdentity = useCallback((identity) => {
    setState(prev => {
      const messages = applyIdentity(prev.rawMessages, identity);
      return {
        ...prev,
        selectedIdentity: identity,
        messages,
      };
    });
  }, []);

  /**
   * Load the sample / demo archive.
   */
  const loadSample = useCallback(() => {
    cleanupUrls();
    const { messages, participants, chatName } = SAMPLE_CHAT;
    const withIdentity = applyIdentity(messages, participants[1]);
    setState(prev => ({
      ...prev,
      phase: 'chat',
      error: null,
      rawMessages: messages,
      messages: withIdentity,
      participants,
      selectedIdentity: participants[1],
      chatName,
      isSample: true,
      zipFileName: 'sample-chat.zip',
      archiveStats: {
        fileCount: 15,
        totalUncompressed: 0,
        zipSize: 0,
        mediaCount: 5,
      },
    }));
  }, [cleanupUrls]);

  /**
   * Clear the current archive and go back to upload.
   */
  const clearArchive = useCallback(() => {
    cleanupUrls();
    setState({
      phase: 'upload',
      error: null,
      loadingStage: '',
      loadingProgress: 0,
      textFiles: [],
      selectedTextFile: null,
      mediaMap: null,
      urlMap: null,
      archiveStats: null,
      zipFileName: '',
      rawMessages: [],
      messages: [],
      participants: [],
      dateFormat: null,
      needsDateFormatSelection: false,
      selectedIdentity: null,
      chatName: '',
      isSample: false,
    });
  }, [cleanupUrls]);

  return {
    ...state,
    loadZip,
    selectTextFile,
    confirmDateFormat,
    selectIdentity,
    changeIdentity,
    loadSample,
    clearArchive,
  };
}

function deriveChatName(filename) {
  return filename
    .replace(/\.zip$/i, '')
    .replace(/WhatsApp Chat with\s*/i, '')
    .replace(/_chat\.txt$/i, '')
    .replace(/chat\.txt$/i, '')
    .trim() || 'Chat';
}
