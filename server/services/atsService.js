/**
 * ATS (Applicant Tracking System) Scoring Service
 * Analyzes CV data and provides scores, recommendations, and insights
 */

/**
 * Calculate overall ATS score for a CV
 * @param {Object} cvData - Complete CV data
 * @returns {Object} - Score and breakdown
 */
export function calculateATSScore(cvData) {
    const scores = {
        contactInfo: scoreContactInfo(cvData),
        summary: scoreSummary(cvData.summary),
        experience: scoreExperience(cvData.experience),
        education: scoreEducation(cvData.education),
        skills: scoreSkills(cvData.skills),
        projects: scoreProjects(cvData.projects),
        formatting: scoreFormatting(cvData)
    };

    // Weighted calculation
    const weights = {
        contactInfo: 0.10,
        summary: 0.15,
        experience: 0.30,
        education: 0.15,
        skills: 0.15,
        projects: 0.10,
        formatting: 0.05
    };

    const overallScore = Math.round(
        Object.keys(scores).reduce((total, key) => {
            return total + (scores[key] * weights[key]);
        }, 0)
    );

    return {
        overallScore,
        scores,
        weights
    };
}

/**
 * Score contact information completeness
 */
function scoreContactInfo(cvData) {
    let score = 0;
    const maxScore = 100;
    const fields = ['fullName', 'email', 'phone', 'location'];

    fields.forEach(field => {
        if (cvData[field] && cvData[field].trim().length > 0) {
            score += maxScore / fields.length;
        }
    });

    // Bonus for LinkedIn/portfolio
    if (cvData.linkedin && cvData.linkedin.trim().length > 0) {
        score = Math.min(100, score + 10);
    }

    return Math.round(score);
}

/**
 * Score professional summary
 */
function scoreSummary(summary) {
    if (!summary || summary.trim().length === 0) {
        return 0;
    }

    let score = 40; // Base score for having a summary
    const wordCount = summary.split(/\s+/).length;
    const charCount = summary.length;

    // Optimal length: 50-150 words
    if (wordCount >= 50 && wordCount <= 150) {
        score += 30;
    } else if (wordCount >= 30 && wordCount < 50) {
        score += 20;
    } else if (wordCount > 150 && wordCount <= 200) {
        score += 20;
    } else if (wordCount < 30) {
        score += 10;
    }

    // Check for action verbs and impact words
    const actionVerbs = ['led', 'developed', 'managed', 'created', 'implemented', 'achieved', 'improved', 'increased', 'reduced', 'delivered'];
    const hasActionVerbs = actionVerbs.some(verb => summary.toLowerCase().includes(verb));
    if (hasActionVerbs) {
        score += 15;
    }

    // Check for numbers/metrics
    const hasNumbers = /\d+/.test(summary);
    if (hasNumbers) {
        score += 15;
    }

    return Math.min(100, Math.round(score));
}

/**
 * Score work experience section
 */
function scoreExperience(experience) {
    if (!experience || experience.length === 0) {
        return 0;
    }

    let score = 30; // Base score for having experience
    const entryCount = experience.length;

    // Score based on number of entries
    if (entryCount >= 3) {
        score += 20;
    } else if (entryCount === 2) {
        score += 15;
    } else if (entryCount === 1) {
        score += 10;
    }

    // Analyze each entry
    let detailScore = 0;
    experience.forEach(entry => {
        let entryScore = 0;

        // Has company and position
        if (entry.company && entry.position) {
            entryScore += 10;
        }

        // Has dates
        if (entry.startDate && entry.endDate) {
            entryScore += 5;
        }

        // Description quality
        if (entry.description) {
            const wordCount = entry.description.split(/\s+/).length;
            if (wordCount >= 50) {
                entryScore += 15;
            } else if (wordCount >= 30) {
                entryScore += 10;
            } else if (wordCount >= 15) {
                entryScore += 5;
            }

            // Check for achievements/metrics
            const hasMetrics = /\d+%|\d+\+|increased|decreased|improved|reduced/i.test(entry.description);
            if (hasMetrics) {
                entryScore += 10;
            }
        }

        detailScore += entryScore;
    });

    // Average detail score
    const avgDetailScore = detailScore / entryCount;
    score += Math.min(50, avgDetailScore);

    return Math.min(100, Math.round(score));
}

/**
 * Score education section
 */
function scoreEducation(education) {
    if (!education || education.length === 0) {
        return 0;
    }

    let score = 40; // Base score for having education

    education.forEach(entry => {
        // Has degree and institution
        if (entry.degree && entry.institution) {
            score += 20;
        }

        // Has dates
        if (entry.startDate && entry.endDate) {
            score += 10;
        }

        // Has description/achievements
        if (entry.description && entry.description.trim().length > 20) {
            score += 15;
        }

        // Has GPA or honors
        if (entry.gpa || (entry.description && /honors|dean's list|magna cum laude|summa cum laude/i.test(entry.description))) {
            score += 15;
        }
    });

    return Math.min(100, Math.round(score / education.length));
}

/**
 * Score skills section
 */
function scoreSkills(skills) {
    if (!skills || skills.length === 0) {
        return 0;
    }

    let score = 30; // Base score for having skills
    const skillCount = skills.length;

    // Score based on number of skills
    if (skillCount >= 10) {
        score += 40;
    } else if (skillCount >= 6) {
        score += 30;
    } else if (skillCount >= 3) {
        score += 20;
    } else {
        score += 10;
    }

    // Check for categorization (if skills have categories)
    const hasCategories = skills.some(skill => skill.category);
    if (hasCategories) {
        score += 15;
    }

    // Check for proficiency levels
    const hasProficiency = skills.some(skill => skill.level || skill.proficiency);
    if (hasProficiency) {
        score += 15;
    }

    return Math.min(100, Math.round(score));
}

/**
 * Score projects section
 */
function scoreProjects(projects) {
    if (!projects || projects.length === 0) {
        return 50; // Not critical, so 50% for not having projects
    }

    let score = 60; // Base score for having projects

    projects.forEach(project => {
        let projectScore = 0;

        // Has title and description
        if (project.title && project.description) {
            projectScore += 15;
        }

        // Description quality
        if (project.description) {
            const wordCount = project.description.split(/\s+/).length;
            if (wordCount >= 30) {
                projectScore += 10;
            } else if (wordCount >= 15) {
                projectScore += 5;
            }
        }

        // Has technologies
        if (project.technologies && project.technologies.length > 0) {
            projectScore += 10;
        }

        // Has link
        if (project.link) {
            projectScore += 5;
        }

        score += projectScore;
    });

    return Math.min(100, Math.round(score / Math.max(1, projects.length)));
}

/**
 * Score formatting and ATS-friendliness
 */
function scoreFormatting(cvData) {
    let score = 50; // Base score

    // Check for consistent date formats
    const allDates = [];
    ['experience', 'education', 'projects'].forEach(section => {
        if (cvData[section]) {
            cvData[section].forEach(entry => {
                if (entry.startDate) allDates.push(entry.startDate);
                if (entry.endDate) allDates.push(entry.endDate);
            });
        }
    });

    // Simple consistency check
    if (allDates.length > 0) {
        score += 25;
    }

    // No special characters in critical fields
    const criticalText = [cvData.fullName, cvData.email, cvData.summary].join(' ');
    const hasMinimalSpecialChars = !/[<>{}[\]\\|~`]/.test(criticalText);
    if (hasMinimalSpecialChars) {
        score += 25;
    }

    return Math.min(100, Math.round(score));
}

/**
 * Analyze CV and provide detailed section breakdown
 */
export function analyzeSections(cvData) {
    const scoreData = calculateATSScore(cvData);
    const sections = [];

    // Contact Info
    sections.push({
        name: 'Contact Information',
        score: scoreData.scores.contactInfo,
        weight: scoreData.weights.contactInfo,
        status: getStatus(scoreData.scores.contactInfo),
        issues: getContactIssues(cvData),
        strengths: getContactStrengths(cvData)
    });

    // Summary
    sections.push({
        name: 'Professional Summary',
        score: scoreData.scores.summary,
        weight: scoreData.weights.summary,
        status: getStatus(scoreData.scores.summary),
        issues: getSummaryIssues(cvData.summary),
        strengths: getSummaryStrengths(cvData.summary)
    });

    // Experience
    sections.push({
        name: 'Work Experience',
        score: scoreData.scores.experience,
        weight: scoreData.weights.experience,
        status: getStatus(scoreData.scores.experience),
        issues: getExperienceIssues(cvData.experience),
        strengths: getExperienceStrengths(cvData.experience)
    });

    // Education
    sections.push({
        name: 'Education',
        score: scoreData.scores.education,
        weight: scoreData.weights.education,
        status: getStatus(scoreData.scores.education),
        issues: getEducationIssues(cvData.education),
        strengths: getEducationStrengths(cvData.education)
    });

    // Skills
    sections.push({
        name: 'Skills',
        score: scoreData.scores.skills,
        weight: scoreData.weights.skills,
        status: getStatus(scoreData.scores.skills),
        issues: getSkillsIssues(cvData.skills),
        strengths: getSkillsStrengths(cvData.skills)
    });

    // Projects
    sections.push({
        name: 'Projects',
        score: scoreData.scores.projects,
        weight: scoreData.weights.projects,
        status: getStatus(scoreData.scores.projects),
        issues: getProjectsIssues(cvData.projects),
        strengths: getProjectsStrengths(cvData.projects)
    });

    return {
        overallScore: scoreData.overallScore,
        sections,
        weakSections: sections.filter(s => s.score < 60)
    };
}

/**
 * Get status label for score
 */
function getStatus(score) {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Weak';
}

/**
 * Get issues for each section
 */
function getContactIssues(cvData) {
    const issues = [];
    if (!cvData.email) issues.push('Missing email address');
    if (!cvData.phone) issues.push('Missing phone number');
    if (!cvData.location) issues.push('Missing location');
    if (!cvData.linkedin) issues.push('Consider adding LinkedIn profile');
    return issues;
}

function getSummaryIssues(summary) {
    const issues = [];
    if (!summary || summary.trim().length === 0) {
        issues.push('Professional summary is missing');
        return issues;
    }

    const wordCount = summary.split(/\s+/).length;
    if (wordCount < 30) issues.push('Summary is too short (aim for 50-150 words)');
    if (wordCount > 200) issues.push('Summary is too long (aim for 50-150 words)');

    const actionVerbs = ['led', 'developed', 'managed', 'created', 'implemented'];
    const hasActionVerbs = actionVerbs.some(verb => summary.toLowerCase().includes(verb));
    if (!hasActionVerbs) issues.push('Add action verbs (led, developed, managed, etc.)');

    if (!/\d+/.test(summary)) issues.push('Include quantifiable achievements');

    return issues;
}

function getExperienceIssues(experience) {
    const issues = [];
    if (!experience || experience.length === 0) {
        issues.push('No work experience added');
        return issues;
    }

    if (experience.length < 2) issues.push('Add more work experience entries');

    experience.forEach((entry, i) => {
        if (!entry.description || entry.description.split(/\s+/).length < 30) {
            issues.push(`Entry ${i + 1}: Add more detailed description`);
        }
        if (!entry.startDate || !entry.endDate) {
            issues.push(`Entry ${i + 1}: Missing dates`);
        }
    });

    return issues;
}

function getEducationIssues(education) {
    const issues = [];
    if (!education || education.length === 0) {
        issues.push('No education added');
        return issues;
    }

    education.forEach((entry, i) => {
        if (!entry.degree) issues.push(`Entry ${i + 1}: Missing degree`);
        if (!entry.institution) issues.push(`Entry ${i + 1}: Missing institution`);
        if (!entry.startDate || !entry.endDate) issues.push(`Entry ${i + 1}: Missing dates`);
    });

    return issues;
}

function getSkillsIssues(skills) {
    const issues = [];
    if (!skills || skills.length === 0) {
        issues.push('No skills added');
        return issues;
    }

    if (skills.length < 5) issues.push('Add more skills (aim for 8-12)');

    return issues;
}

function getProjectsIssues(projects) {
    const issues = [];
    if (!projects || projects.length === 0) {
        issues.push('Consider adding projects to showcase your work');
        return issues;
    }

    projects.forEach((project, i) => {
        if (!project.description || project.description.split(/\s+/).length < 15) {
            issues.push(`Project ${i + 1}: Add more detailed description`);
        }
        if (!project.technologies || project.technologies.length === 0) {
            issues.push(`Project ${i + 1}: List technologies used`);
        }
    });

    return issues;
}

/**
 * Get strengths for each section
 */
function getContactStrengths(cvData) {
    const strengths = [];
    if (cvData.email) strengths.push('Email provided');
    if (cvData.phone) strengths.push('Phone number provided');
    if (cvData.location) strengths.push('Location provided');
    if (cvData.linkedin) strengths.push('LinkedIn profile included');
    return strengths;
}

function getSummaryStrengths(summary) {
    const strengths = [];
    if (!summary) return strengths;

    const wordCount = summary.split(/\s+/).length;
    if (wordCount >= 50 && wordCount <= 150) strengths.push('Optimal length');
    if (/\d+/.test(summary)) strengths.push('Includes quantifiable achievements');

    const actionVerbs = ['led', 'developed', 'managed', 'created', 'implemented'];
    if (actionVerbs.some(verb => summary.toLowerCase().includes(verb))) {
        strengths.push('Uses strong action verbs');
    }

    return strengths;
}

function getExperienceStrengths(experience) {
    const strengths = [];
    if (!experience || experience.length === 0) return strengths;

    if (experience.length >= 3) strengths.push('Multiple work experiences');

    const hasMetrics = experience.some(e =>
        e.description && /\d+%|\d+\+|increased|decreased|improved/i.test(e.description)
    );
    if (hasMetrics) strengths.push('Includes quantifiable achievements');

    return strengths;
}

function getEducationStrengths(education) {
    const strengths = [];
    if (!education || education.length === 0) return strengths;

    if (education.every(e => e.degree && e.institution)) {
        strengths.push('Complete education information');
    }

    return strengths;
}

function getSkillsStrengths(skills) {
    const strengths = [];
    if (!skills || skills.length === 0) return strengths;

    if (skills.length >= 8) strengths.push('Comprehensive skills list');

    return strengths;
}

function getProjectsStrengths(projects) {
    const strengths = [];
    if (!projects || projects.length === 0) return strengths;

    if (projects.length >= 2) strengths.push('Multiple projects showcased');

    const hasTech = projects.every(p => p.technologies && p.technologies.length > 0);
    if (hasTech) strengths.push('Technologies clearly listed');

    return strengths;
}

/**
 * Identify weak sections that need improvement
 */
export function identifyWeakSections(analysis) {
    return analysis.sections
        .filter(section => section.score < 60)
        .sort((a, b) => a.score - b.score) // Weakest first
        .map(section => ({
            name: section.name,
            score: section.score,
            issues: section.issues,
            priority: section.score < 40 ? 'high' : 'medium'
        }));
}
