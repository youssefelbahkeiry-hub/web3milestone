'use strict';

const MIN_LENGTH = 8;
const STRONG_LENGTH = 12;
const MAX_BYTES = 72;

const COMMON_PASSWORDS = new Set([
    'password',
    'password1',
    'password123',
    'password1!',
    'password123!',
    '12345678',
    '123456789',
    'qwerty123',
    'qwerty123!',
    'admin123',
    'admin123!',
    'welcome1',
    'welcome1!',
    'iloveyou1',
    'p@ssw0rd',
    'p@ssword1',
]);

const RULES = [
    {
        pass: (value) => value.length >= MIN_LENGTH,
        hint: `Use at least ${MIN_LENGTH} characters`,
    },
    { pass: (value) => /[a-z]/.test(value), hint: 'Add a lowercase letter' },
    { pass: (value) => /[A-Z]/.test(value), hint: 'Add an uppercase letter' },
    { pass: (value) => /[0-9]/.test(value), hint: 'Add a digit' },
    {
        pass: (value) => /[^A-Za-z0-9\s]/.test(value),
        hint: 'Add a special character (for example ! @ # $)',
    },
];

const scoreRules = (value) => {
    const feedback = [];
    let score = 0;
    for (const rule of RULES) {
        if (rule.pass(value)) score += 1;
        else feedback.push(rule.hint);
    }
    return { score, feedback };
};

const extraProblems = (value, username) => {
    const problems = [];
    if (value.length < MIN_LENGTH) problems.push('short');
    if (Buffer.byteLength(value, 'utf8') > MAX_BYTES) {
        problems.push(`Use at most ${MAX_BYTES} bytes (about ${MAX_BYTES} English characters)`);
    }
    if (COMMON_PASSWORDS.has(value.toLowerCase())) problems.push('This password is too common');
    const name = typeof username === 'string' ? username.trim().toLowerCase() : '';
    if (name.length >= 3 && value.toLowerCase().includes(name)) {
        problems.push('Do not use your username in the password');
    }
    return problems;
};

const chooseStrength = (score, length, blocked) => {
    if (blocked || score < 4) return 'weak';
    if (score === 5 && length >= STRONG_LENGTH) return 'strong';
    return 'medium';
};

const checkPasswordStrength = (password, username = '') => {
    const value = typeof password === 'string' ? password : '';
    const { score, feedback } = scoreRules(value);
    const problems = extraProblems(value, username);
    const blocked = problems.length > 0;

    for (const problem of problems) {
        if (problem !== 'short') feedback.push(problem);
    }

    const strength = chooseStrength(score, value.length, blocked);
    if (!blocked && score === 5 && strength === 'medium') {
        feedback.push(`Use ${STRONG_LENGTH} or more characters to make it strong`);
    }

    return { score, strength, feedback };
};

module.exports = { checkPasswordStrength };
