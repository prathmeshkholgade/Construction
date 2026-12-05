import { LIMITS } from '../limits.js';

export const commonMessages = {
  invalidInput: 'Please check the highlighted fields and try again',
  unknownField: 'This field is not allowed',
  networkError: 'Could not reach the server. Check your connection and try again',
  id: { invalid: 'ID must be a positive whole number' },
  page: { invalid: 'Page must be a whole number of 1 or more' },
  pageSize: {
    invalid: `Page size must be a whole number between 1 and ${LIMITS.pagination.maxPageSize}`,
  },
  upload: {
    tooLarge: 'The file is too large',
    invalidType: 'This file type is not allowed',
    unexpected: 'Unexpected file or too many files',
  },
  image: {
    invalidType: 'The image must be a JPG, PNG or WebP file',
    tooLarge: `The image must be at most ${LIMITS.image.maxMegabytes} MB`,
  },
};
