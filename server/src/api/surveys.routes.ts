import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { pool } from '../remult.config';

const router = Router();

// Committee routes - Create survey
router.post('/', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { committeeId, title, description, type, recipientType, deadline, allowAnonymous, questions } = req.body;

    console.log('Create survey request body:', JSON.stringify(req.body, null, 2));
    console.log('Questions received:', questions);

    if (!committeeId || !title) {
      return res.status(400).json({ error: 'Missing required fields: committeeId and title are required' });
    }

    if (!questions || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: 'At least one question is required' });
    }

    // Verify user is committee member
    const userCheck = await pool.query(
      'SELECT committee_id FROM users WHERE id = $1',
      [req.user.userId]
    );

    if (userCheck.rows.length === 0 || !userCheck.rows[0].committee_id) {
      return res.status(403).json({ error: 'User is not linked to a committee' });
    }

    const userCommitteeId = userCheck.rows[0].committee_id;
    if (userCommitteeId !== committeeId) {
      return res.status(403).json({ error: 'Forbidden - committee ID mismatch' });
    }

    // Create survey
    // Convert deadline string to Date if provided
    let deadlineDate = null;
    if (deadline) {
      deadlineDate = deadline instanceof Date ? deadline : new Date(deadline);
      if (isNaN(deadlineDate.getTime())) {
        return res.status(400).json({ error: 'Invalid deadline date format' });
      }
    }

    const surveyResult = await pool.query(
      `INSERT INTO surveys (committee_id, title, description, type, recipient_type, status, deadline, allow_anonymous, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [committeeId, title, description || null, type || 'survey', recipientType || 'both', 'draft', deadlineDate, allowAnonymous || false, req.user.userId]
    );

    const survey = surveyResult.rows[0];

    // Create questions
    console.log('Creating questions, count:', questions.length);
    for (let i = 0; i < questions.length; i++) {
      const question = questions[i];
      console.log(`Creating question ${i}:`, question);
      
      if (!question.questionText || !question.questionType) {
        console.error(`Question ${i} is missing required fields:`, question);
        continue;
      }
      
      const questionResult = await pool.query(
        `INSERT INTO survey_questions (survey_id, question_text, question_type, is_required, order_index)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [survey.id, question.questionText, question.questionType, question.isRequired || false, i]
      );

      const createdQuestion = questionResult.rows[0];
      console.log(`Created question ${i} with ID:`, createdQuestion.id);

      // Create options if needed
      if (question.options && Array.isArray(question.options) && question.options.length > 0) {
        console.log(`Creating ${question.options.length} options for question ${i}`);
        for (let j = 0; j < question.options.length; j++) {
          const option = question.options[j];
          if (option.optionText) {
            await pool.query(
              `INSERT INTO survey_options (question_id, option_text, order_index)
               VALUES ($1, $2, $3)`,
              [createdQuestion.id, option.optionText, j]
            );
          }
        }
      }
    }

    // Format response - convert snake_case to camelCase
    const formattedSurvey = {
      id: survey.id,
      committeeId: survey.committee_id,
      title: survey.title,
      description: survey.description,
      type: survey.type,
      recipientType: survey.recipient_type,
      status: survey.status,
      deadline: survey.deadline,
      allowAnonymous: survey.allow_anonymous,
      createdBy: survey.created_by,
      createdAt: survey.created_at,
      updatedAt: survey.updated_at
    };

    res.json(formattedSurvey);
  } catch (error: any) {
    console.error('Create survey error:', error);
    console.error('Error stack:', error.stack);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail,
      constraint: error.constraint,
      table: error.table
    });
    res.status(500).json({ 
      error: error.message || 'Failed to create survey',
      details: process.env.NODE_ENV === 'development' ? {
        code: error.code,
        detail: error.detail,
        constraint: error.constraint,
        table: error.table
      } : undefined
    });
  }
});

// Owner routes - Get all surveys for owner (MUST be before /unread-count and /:id routes)
// This route is mounted at /api/owner/surveys, so we check if user is an owner
router.get('/', authMiddleware, async (req, res, next) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Check if this is an owner route by checking req.baseUrl
    // If baseUrl contains '/owner/surveys', this is an owner route
    // If baseUrl contains '/committee/surveys', skip this route and let committee route handle it
    if (req.baseUrl && req.baseUrl.includes('/committee/surveys')) {
      // This is a committee route request, skip this handler
      return next();
    }

    // Get user's ownerId from database
    const userResult = await pool.query(
      'SELECT owner_id FROM users WHERE id::text = $1',
      [req.user.userId]
    );

    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.status(403).json({ error: 'User is not linked to an owner' });
    }

    const ownerId = userResult.rows[0].owner_id;
    
    // Get owner's committee_id from apartments
    const ownerCommitteeResult = await pool.query(
      `SELECT DISTINCT b.committee_id
       FROM apartments a
       JOIN buildings b ON a.building_id = b.id
       WHERE a.owner_id = $1 OR a.tenant_id = $1
       LIMIT 1`,
      [ownerId]
    );
    
    if (ownerCommitteeResult.rows.length === 0) {
      return res.json([]);
    }
    
    const committeeId = ownerCommitteeResult.rows[0].committee_id;
    
    // Get all published surveys for owner's committee with participant info
    const result = await pool.query(
      `SELECT s.*, 
              sp.responded_at,
              sp.viewed_at,
              CASE WHEN sp.responded_at IS NOT NULL THEN true ELSE false END as has_responded
       FROM surveys s
       LEFT JOIN survey_participants sp ON s.id = sp.survey_id AND sp.owner_id = $1
       WHERE s.committee_id = $2
         AND s.status = 'published'
       ORDER BY s.created_at DESC`,
      [ownerId, committeeId]
    );

    // Format response - convert snake_case to camelCase
    const formattedSurveys = result.rows.map((row: any) => ({
      id: row.id,
      committeeId: row.committee_id,
      title: row.title,
      description: row.description,
      type: row.type,
      recipientType: row.recipient_type,
      status: row.status,
      deadline: row.deadline,
      allowAnonymous: row.allow_anonymous,
      createdBy: row.created_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      hasResponded: row.has_responded || false,
      respondedAt: row.responded_at || null,
      viewedAt: row.viewed_at || null
    }));

    res.json(formattedSurveys);
  } catch (error: any) {
    console.error('Get owner surveys error:', error);
    res.status(500).json({ error: error.message || 'Failed to get surveys' });
  }
});

// Owner routes - Get unread surveys count (MUST be before any /:id routes)
router.get('/unread-count', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized', count: 0 });
    }

    // Get user's ownerId from database
    const userResult = await pool.query(
      'SELECT owner_id FROM users WHERE id = $1',
      [req.user.userId]
    );

    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.status(403).json({ error: 'User is not linked to an owner', count: 0 });
    }

    const ownerId = userResult.rows[0].owner_id;
    
    // Check if pool is available
    if (!pool) {
      return res.json({ count: 0 });
    }
    
    // Check if surveys and survey_participants tables exist
    let surveysTableCheck;
    let participantsTableCheck;
    try {
      surveysTableCheck = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'surveys'
        )
      `);
      
      participantsTableCheck = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'survey_participants'
        )
      `);
    } catch (dbError: any) {
      console.error('Get unread surveys count - table check error:', dbError);
      return res.json({ count: 0 });
    }
    
    if (!surveysTableCheck.rows[0].exists || !participantsTableCheck.rows[0].exists) {
      // Tables don't exist yet, return 0
      return res.json({ count: 0 });
    }
    
    try {
      // First, get owner's committee_id from apartments
      const ownerCommitteeResult = await pool.query(
        `SELECT DISTINCT b.committee_id
         FROM apartments a
         JOIN buildings b ON a.building_id = b.id
         WHERE a.owner_id = $1 OR a.tenant_id = $1
         LIMIT 1`,
        [ownerId]
      );
      
      if (ownerCommitteeResult.rows.length === 0) {
        return res.json({ count: 0 });
      }
      
      const committeeId = ownerCommitteeResult.rows[0].committee_id;
      
      // First, ensure owner is a participant in all published surveys for their committee
      // This handles cases where survey was published before owner joined or owner doesn't have apartment
      await pool.query(
        `INSERT INTO survey_participants (survey_id, owner_id)
         SELECT s.id, $1
         FROM surveys s
         WHERE s.committee_id = $2
           AND s.status = 'published'
           AND NOT EXISTS (
             SELECT 1 FROM survey_participants sp 
             WHERE sp.survey_id = s.id AND sp.owner_id = $1
           )
         ON CONFLICT (survey_id, owner_id) DO NOTHING`,
        [ownerId, committeeId]
      );
      
      // Count surveys where:
      // 1. Survey is published and belongs to owner's committee
      // 2. Owner is a participant (in survey_participants)
      // 3. Owner hasn't responded yet (responded_at IS NULL)
      // Note: We include surveys even if deadline passed, as long as owner hasn't responded
      // This ensures owners see surveys they missed
      const result = await pool.query(
        `SELECT COUNT(*) as count
         FROM surveys s
         INNER JOIN survey_participants sp ON s.id = sp.survey_id AND sp.owner_id = $1
         WHERE s.committee_id = $2
           AND s.status = 'published'
           AND (sp.responded_at IS NULL)`,
        [ownerId, committeeId]
      );
      
      const count = parseInt(result.rows[0].count) || 0;
      
      return res.json({ count });
    } catch (dbError: any) {
      console.error('Get unread surveys count - query error:', dbError);
      console.error('Error stack:', dbError.stack);
      return res.json({ count: 0 });
    }
  } catch (error: any) {
    console.error('Get unread surveys count error:', error);
    console.error('Error stack:', error.stack);
    // Return 0 instead of error to prevent UI issues
    res.json({ count: 0 });
  }
});

// Committee routes - Get all surveys
// This route handles requests to /api/committee/surveys
router.get('/', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Check if this is a committee route by checking req.baseUrl
    // If baseUrl contains '/owner/surveys', this shouldn't be here (should be handled by owner route)
    if (req.baseUrl && req.baseUrl.includes('/owner/surveys')) {
      return res.status(404).json({ error: 'Not found' });
    }

    // Note: users.id is character varying, not UUID
    const userCheck = await pool.query(
      'SELECT committee_id FROM users WHERE id::text = $1',
      [req.user.userId]
    );

    if (userCheck.rows.length === 0 || !userCheck.rows[0].committee_id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const committeeId = userCheck.rows[0].committee_id;

    const result = await pool.query(
      `SELECT s.*, 
              COUNT(DISTINCT sp.id) as participants_count,
              COUNT(DISTINCT CASE WHEN sp.responded_at IS NOT NULL THEN sp.id END) as responses_count
       FROM surveys s
       LEFT JOIN survey_participants sp ON s.id = sp.survey_id
       WHERE s.committee_id = $1
       GROUP BY s.id
       ORDER BY s.created_at DESC`,
      [committeeId]
    );

    // Format response - convert snake_case to camelCase
    const formattedSurveys = result.rows.map((row: any) => ({
      id: row.id,
      committeeId: row.committee_id,
      title: row.title,
      description: row.description,
      type: row.type,
      recipientType: row.recipient_type,
      status: row.status,
      deadline: row.deadline,
      allowAnonymous: row.allow_anonymous,
      createdBy: row.created_by,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      participantsCount: parseInt(row.participants_count) || 0,
      responsesCount: parseInt(row.responses_count) || 0
    }));

    res.json(formattedSurveys);
  } catch (error: any) {
    console.error('Get surveys error:', error);
    res.status(500).json({ error: error.message || 'Failed to get surveys' });
  }
});

// Committee routes - Get survey with questions
// This route is mounted at /api/committee/surveys, so we check if user is a committee member
router.get('/:id', authMiddleware, async (req, res, next) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Check if this is an owner route by checking the baseUrl
    // This route is mounted at /api/committee/surveys, so if baseUrl doesn't match, it's an owner route
    if (req.baseUrl !== '/api/committee/surveys') {
      return next();
    }

    // Check if user is a committee member (has committee_id)
    // This distinguishes it from owner routes
    const userCheck = await pool.query(
      'SELECT committee_id, owner_id FROM users WHERE id = $1',
      [req.user.userId]
    );

    if (userCheck.rows.length === 0) {
      return res.status(401).json({ error: 'User not found' });
    }

    // If user is an owner (has owner_id) but not a committee member, call next() to let owner route handle it
    // This allows the owner route (mounted at /api/owner/surveys) to handle it
    if (!userCheck.rows[0].committee_id && userCheck.rows[0].owner_id) {
      return next();
    }

    // Verify user is a committee member
    if (!userCheck.rows[0].committee_id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { id } = req.params;

    // Validate id is a UUID (not "unread-count" or other special paths)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    // Get survey
    const surveyResult = await pool.query(
      'SELECT * FROM surveys WHERE id = $1',
      [id]
    );

    if (surveyResult.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    const survey = surveyResult.rows[0];

    // Get questions with options
    const questionsResult = await pool.query(
      `SELECT q.*, 
              COALESCE(
                json_agg(
                  json_build_object('id', o.id, 'optionText', o.option_text, 'orderIndex', o.order_index)
                  ORDER BY o.order_index
                ) FILTER (WHERE o.id IS NOT NULL),
                '[]'::json
              ) as options
       FROM survey_questions q
       LEFT JOIN survey_options o ON q.id = o.question_id
       WHERE q.survey_id = $1
       GROUP BY q.id
       ORDER BY q.order_index`,
      [id]
    );

    // Format survey response - convert snake_case to camelCase
    const formattedSurvey = {
      id: survey.id,
      committeeId: survey.committee_id,
      title: survey.title,
      description: survey.description,
      type: survey.type,
      recipientType: survey.recipient_type,
      status: survey.status,
      deadline: survey.deadline,
      allowAnonymous: survey.allow_anonymous,
      createdBy: survey.created_by,
      createdAt: survey.created_at,
      updatedAt: survey.updated_at,
      questions: questionsResult.rows.map((q: any) => ({
        id: q.id,
        surveyId: q.survey_id,
        questionText: q.question_text,
        questionType: q.question_type,
        isRequired: q.is_required,
        orderIndex: q.order_index,
        createdAt: q.created_at,
        options: (q.options || []).map((opt: any) => ({
          id: opt.id,
          questionId: opt.questionId || q.id,
          optionText: opt.optionText,
          orderIndex: opt.orderIndex
        }))
      }))
    };

    res.json(formattedSurvey);
  } catch (error: any) {
    console.error('Get survey error:', error);
    res.status(500).json({ error: error.message || 'Failed to get survey' });
  }
});

// Committee routes - Update survey (only draft)
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;
    const { title, description, type, recipientType, deadline, allowAnonymous, questions } = req.body;

    // Check if survey exists and is draft
    const surveyCheck = await pool.query(
      'SELECT * FROM surveys WHERE id = $1',
      [id]
    );

    if (surveyCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    if (surveyCheck.rows[0].status !== 'draft') {
      return res.status(400).json({ error: 'Can only update draft surveys' });
    }

    // Convert deadline string to Date if provided
    let deadlineDate = null;
    if (deadline) {
      deadlineDate = deadline instanceof Date ? deadline : new Date(deadline);
      if (isNaN(deadlineDate.getTime())) {
        return res.status(400).json({ error: 'Invalid deadline date format' });
      }
    }

    // Update survey
    await pool.query(
      `UPDATE surveys 
       SET title = $1, description = $2, type = $3, recipient_type = $4, deadline = $5, allow_anonymous = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7`,
      [title, description || null, type || 'survey', recipientType || 'both', deadlineDate, allowAnonymous || false, id]
    );

    // Delete existing questions and options
    await pool.query('DELETE FROM survey_questions WHERE survey_id = $1', [id]);

    // Create new questions
    if (questions && Array.isArray(questions)) {
      for (let i = 0; i < questions.length; i++) {
        const question = questions[i];
        const questionResult = await pool.query(
          `INSERT INTO survey_questions (survey_id, question_text, question_type, is_required, order_index)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
          [id, question.questionText, question.questionType, question.isRequired || false, i]
        );

        const createdQuestion = questionResult.rows[0];

        // Create options if needed
        if (question.options && Array.isArray(question.options)) {
          for (let j = 0; j < question.options.length; j++) {
            await pool.query(
              `INSERT INTO survey_options (question_id, option_text, order_index)
               VALUES ($1, $2, $3)`,
              [createdQuestion.id, question.options[j].optionText, j]
            );
          }
        }
      }
    }

    res.json({ success: true });
  } catch (error: any) {
    console.error('Update survey error:', error);
    res.status(500).json({ error: error.message || 'Failed to update survey' });
  }
});

// Committee routes - Delete survey
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    // Check if survey exists
    const surveyCheck = await pool.query(
      'SELECT * FROM surveys WHERE id = $1',
      [id]
    );

    if (surveyCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    // Delete survey (cascade will delete questions, options, responses, participants)
    await pool.query('DELETE FROM surveys WHERE id = $1', [id]);

    res.json({ success: true });
  } catch (error: any) {
    console.error('Delete survey error:', error);
    res.status(500).json({ error: error.message || 'Failed to delete survey' });
  }
});

// Committee routes - Publish survey
router.post('/:id/publish', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    // Update survey status
    await pool.query(
      'UPDATE surveys SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      ['published', id]
    );

    // Get survey details
    const surveyResult = await pool.query(
      'SELECT * FROM surveys WHERE id = $1',
      [id]
    );

    if (surveyResult.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    const survey = surveyResult.rows[0];

    // Create participants based on recipient_type
    let participantsQuery = '';
    if (survey.recipient_type === 'owners') {
      participantsQuery = `
        INSERT INTO survey_participants (survey_id, owner_id)
        SELECT $1::uuid, a.owner_id
        FROM apartments a
        JOIN buildings b ON a.building_id = b.id
        WHERE b.committee_id = $2::uuid AND a.owner_id IS NOT NULL
        ON CONFLICT (survey_id, owner_id) DO NOTHING
      `;
    } else if (survey.recipient_type === 'tenants') {
      participantsQuery = `
        INSERT INTO survey_participants (survey_id, owner_id)
        SELECT $1::uuid, a.tenant_id
        FROM apartments a
        JOIN buildings b ON a.building_id = b.id
        WHERE b.committee_id = $2::uuid AND a.tenant_id IS NOT NULL
        ON CONFLICT (survey_id, owner_id) DO NOTHING
      `;
    } else {
      participantsQuery = `
        INSERT INTO survey_participants (survey_id, owner_id)
        SELECT DISTINCT $1::uuid, o.id
        FROM owners o
        JOIN apartments a ON (a.owner_id = o.id OR a.tenant_id = o.id)
        JOIN buildings b ON a.building_id = b.id
        WHERE b.committee_id = $2::uuid
        ON CONFLICT (survey_id, owner_id) DO NOTHING
      `;
    }

    await pool.query(participantsQuery, [id, survey.committee_id]);

    res.json({ success: true });
  } catch (error: any) {
    console.error('Publish survey error:', error);
    res.status(500).json({ error: error.message || 'Failed to publish survey' });
  }
});

// Committee routes - Close survey
router.post('/:id/close', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    await pool.query(
      'UPDATE surveys SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      ['closed', id]
    );

    res.json({ success: true });
  } catch (error: any) {
    console.error('Close survey error:', error);
    res.status(500).json({ error: error.message || 'Failed to close survey' });
  }
});

// Committee routes - Get survey responses (with owner details)
router.get('/:id/responses', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    // Get all responses with owner info
    const result = await pool.query(
      `SELECT 
        r.id,
        r.question_id,
        r.owner_id,
        r.response_data,
        r.created_at,
        q.question_text,
        q.question_type,
        o.name as owner_name,
        o.email as owner_email,
        o.phone as owner_phone
       FROM survey_responses r
       JOIN survey_questions q ON r.question_id = q.id
       LEFT JOIN owners o ON r.owner_id = o.id
       WHERE r.survey_id = $1
       ORDER BY r.created_at, q.order_index`,
      [id]
    );

    res.json(result.rows);
  } catch (error: any) {
    console.error('Get responses error:', error);
    res.status(500).json({ error: error.message || 'Failed to get responses' });
  }
});

// Committee routes - Get survey responses in table format (owner per row with all responses)
router.get('/:id/responses-table', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    // Get survey questions to know what questions to include
    const questionsResult = await pool.query(
      `SELECT id, question_text, question_type, order_index
       FROM survey_questions
       WHERE survey_id = $1
       ORDER BY order_index`,
      [id]
    );

    const questions = questionsResult.rows;

    // Get all participants who responded
    const participantsResult = await pool.query(
      `SELECT DISTINCT sp.owner_id, sp.responded_at
       FROM survey_participants sp
       WHERE sp.survey_id = $1 AND sp.responded_at IS NOT NULL
       ORDER BY sp.responded_at`,
      [id]
    );

    // Get apartment info for each owner
    const tableData = await Promise.all(
      participantsResult.rows.map(async (participant: any) => {
        const ownerId = participant.owner_id;
        
        // Get owner info
        const ownerResult = await pool.query(
          `SELECT o.id, o.name, o.email, o.phone
           FROM owners o
           WHERE o.id = $1`,
          [ownerId]
        );

        const owner = ownerResult.rows[0] || {};

        // Get apartment info
        const apartmentResult = await pool.query(
          `SELECT 
            a.number as apartment_number,
            b.name as building_name,
            CASE 
              WHEN a.owner_id = $1 THEN 'בעל הנכס'
              WHEN a.tenant_id = $1 THEN 'דייר'
              ELSE 'לא ידוע'
            END as owner_type
           FROM apartments a
           JOIN buildings b ON a.building_id = b.id
           WHERE a.owner_id = $1 OR a.tenant_id = $1
           LIMIT 1`,
          [ownerId]
        );

        const apartment = apartmentResult.rows[0] || {};
        const apartmentLabel = apartment.apartment_number 
          ? `${apartment.building_name || ''} - דירה ${apartment.apartment_number} (${apartment.owner_type || 'לא ידוע'})`
          : 'לא צוין';

        // Get all responses for this owner
        const responsesResult = await pool.query(
          `SELECT question_id, response_data
           FROM survey_responses
           WHERE survey_id = $1 AND owner_id = $2`,
          [id, ownerId]
        );

        // Create a map of question_id -> response_data
        const responsesMap: Record<string, any> = {};
        responsesResult.rows.forEach((row: any) => {
          let responseData = row.response_data;
          if (typeof responseData === 'string') {
            try {
              responseData = JSON.parse(responseData);
            } catch (e) {
              // If parsing fails, use as is
            }
          }
          responsesMap[row.question_id] = responseData;
        });

        // Build response object with all questions
        const row: any = {
          ownerId: ownerId,
          ownerName: owner.name || 'אנונימי',
          ownerEmail: owner.email || '',
          ownerPhone: owner.phone || '',
          apartment: apartmentLabel,
          respondedAt: participant.responded_at
        };

        // Add response for each question
        for (const question of questions) {
          const response = responsesMap[question.id];
          if (response) {
            // Format response based on question type
            let formattedResponse = '';
            if (question.question_type === 'single_choice') {
              // Get option text
              const optionResult = await pool.query(
                'SELECT option_text FROM survey_options WHERE id = $1',
                [response.optionId]
              );
              formattedResponse = optionResult.rows[0]?.option_text || response.optionId || '';
            } else if (question.question_type === 'multiple_choice') {
              if (Array.isArray(response.optionIds)) {
                const optionTexts = await Promise.all(
                  response.optionIds.map(async (optId: string) => {
                    const optResult = await pool.query(
                      'SELECT option_text FROM survey_options WHERE id = $1',
                      [optId]
                    );
                    return optResult.rows[0]?.option_text || optId;
                  })
                );
                formattedResponse = optionTexts.join(', ');
              } else {
                formattedResponse = '';
              }
            } else if (question.question_type === 'text') {
              formattedResponse = response.text || '';
            } else if (question.question_type === 'rating') {
              formattedResponse = `${response.rating || 0} / 5`;
            } else if (question.question_type === 'yes_no') {
              formattedResponse = response.answer === 'yes' ? 'כן' : 'לא';
            }
            row[`question_${question.id}`] = formattedResponse;
          } else {
            row[`question_${question.id}`] = '';
          }
        }

        return row;
      })
    );

    res.json({
      questions: questions.map((q: any) => ({
        id: q.id,
        text: q.question_text,
        type: q.question_type
      })),
      data: tableData
    });
  } catch (error: any) {
    console.error('Get responses table error:', error);
    res.status(500).json({ error: error.message || 'Failed to get responses table' });
  }
});

// Committee routes - Get survey statistics (aggregated results)
router.get('/:id/stats', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    // Get questions
    const questionsResult = await pool.query(
      `SELECT q.*, 
              COALESCE(
                json_agg(
                  json_build_object('id', o.id, 'optionText', o.option_text, 'orderIndex', o.order_index)
                  ORDER BY o.order_index
                ) FILTER (WHERE o.id IS NOT NULL),
                '[]'::json
              ) as options
       FROM survey_questions q
       LEFT JOIN survey_options o ON q.id = o.question_id
       WHERE q.survey_id = $1
       GROUP BY q.id
       ORDER BY q.order_index`,
      [id]
    );

    const questions = questionsResult.rows;

    // Get statistics for each question
    const stats = await Promise.all(questions.map(async (question: any) => {
      if (question.question_type === 'single_choice' || question.question_type === 'multiple_choice') {
        // Count responses per option
        const optionStats = await pool.query(
          `SELECT 
            o.id as option_id,
            o.option_text,
            COUNT(r.id) as count
           FROM survey_options o
           LEFT JOIN survey_responses r ON r.question_id = $1 
             AND (r.response_data->>'optionId')::uuid = o.id
           WHERE o.question_id = $1
           GROUP BY o.id, o.option_text
           ORDER BY o.order_index`,
          [question.id]
        );

        const totalResponses = await pool.query(
          'SELECT COUNT(DISTINCT owner_id) as count FROM survey_responses WHERE survey_id = $1 AND question_id = $2 AND owner_id IS NOT NULL',
          [id, question.id]
        );

        return {
          ...question,
          optionStats: optionStats.rows,
          totalResponses: parseInt(totalResponses.rows[0].count) || 0
        };
      } else if (question.question_type === 'rating') {
        const ratingStats = await pool.query(
          `SELECT 
            AVG((response_data->>'rating')::numeric) as average,
            MIN((response_data->>'rating')::numeric) as min,
            MAX((response_data->>'rating')::numeric) as max,
            COUNT(*) as count
           FROM survey_responses
           WHERE survey_id = $1 AND question_id = $2`,
          [id, question.id]
        );

        return {
          ...question,
          ratingStats: ratingStats.rows[0]
        };
      } else if (question.question_type === 'yes_no') {
        const yesNoStats = await pool.query(
          `SELECT 
            COUNT(*) FILTER (WHERE response_data->>'answer' = 'yes') as yes_count,
            COUNT(*) FILTER (WHERE response_data->>'answer' = 'no') as no_count,
            COUNT(*) as total
           FROM survey_responses
           WHERE survey_id = $1 AND question_id = $2`,
          [id, question.id]
        );

        return {
          ...question,
          yesNoStats: yesNoStats.rows[0]
        };
      } else {
        // Text questions - just count
        const textStats = await pool.query(
          'SELECT COUNT(*) as count FROM survey_responses WHERE survey_id = $1 AND question_id = $2',
          [id, question.id]
        );

        return {
          ...question,
          textStats: { count: parseInt(textStats.rows[0].count) || 0 }
        };
      }
    }));

    // Get participants info
    const participantsResult = await pool.query(
      `SELECT 
        COUNT(*) as total_participants,
        COUNT(responded_at) as responded_count,
        COUNT(viewed_at) as viewed_count
       FROM survey_participants
       WHERE survey_id = $1`,
      [id]
    );

    res.json({
      questions: stats,
      participants: participantsResult.rows[0]
    });
  } catch (error: any) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: error.message || 'Failed to get statistics' });
  }
});

// Owner routes - Get survey with questions (for responding)
// This route is mounted at /api/owner/surveys, so we check if user is an owner
router.get('/:id', authMiddleware, async (req, res, next) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Check if this is an owner route by verifying the user has an ownerId
    // This distinguishes it from the committee route which checks for committee_id
    const userCheck = await pool.query(
      'SELECT owner_id, committee_id FROM users WHERE id::text = $1',
      [req.user.userId]
    );

    if (userCheck.rows.length === 0) {
      return res.status(401).json({ error: 'User not found' });
    }

    // If user has committee_id but no owner_id, this is likely a committee member
    // trying to access an owner route - let the committee route handle it
    if (!userCheck.rows[0].owner_id && userCheck.rows[0].committee_id) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    // Get user's ownerId from database
    const userResult = await pool.query(
      'SELECT owner_id FROM users WHERE id::text = $1',
      [req.user.userId]
    );

    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.status(403).json({ error: 'User is not linked to an owner' });
    }

    const { id } = req.params;
    const ownerId = userResult.rows[0].owner_id;

    // Check if owner is participant
    const participantCheck = await pool.query(
      'SELECT * FROM survey_participants WHERE survey_id = $1 AND owner_id = $2',
      [id, ownerId]
    );

    if (participantCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    // Get survey
    const surveyResult = await pool.query(
      'SELECT * FROM surveys WHERE id = $1',
      [id]
    );

    if (surveyResult.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    const survey = surveyResult.rows[0];

    // Get questions with options
    const questionsResult = await pool.query(
      `SELECT q.*, 
              COALESCE(
                json_agg(
                  json_build_object('id', o.id, 'optionText', o.option_text, 'orderIndex', o.order_index)
                  ORDER BY o.order_index
                ) FILTER (WHERE o.id IS NOT NULL),
                '[]'::json
              ) as options
       FROM survey_questions q
       LEFT JOIN survey_options o ON q.id = o.question_id
       WHERE q.survey_id = $1
       GROUP BY q.id
       ORDER BY q.order_index`,
      [id]
    );

    survey.questions = questionsResult.rows;

    // Get existing responses if any
    // Note: If survey is anonymous, responses might have owner_id = null
    // But we still need to find the owner's responses, so we check by owner_id
    // If no responses found with owner_id, check if there are any responses at all (for anonymous surveys)
    let responsesResult;
    if (survey.allow_anonymous) {
      // For anonymous surveys, try to find responses by owner_id first
      // If not found, we can't distinguish between different anonymous responses
      // So we'll just check by owner_id
      responsesResult = await pool.query(
        `SELECT 
          id,
          survey_id as "surveyId",
          question_id as "questionId",
          owner_id as "ownerId",
          response_data as "responseData",
          created_at as "createdAt",
          updated_at as "updatedAt"
        FROM survey_responses 
        WHERE survey_id = $1 AND (owner_id = $2 OR owner_id IS NULL)`,
        [id, ownerId]
      );
    } else {
      responsesResult = await pool.query(
        `SELECT 
          id,
          survey_id as "surveyId",
          question_id as "questionId",
          owner_id as "ownerId",
          response_data as "responseData",
          created_at as "createdAt",
          updated_at as "updatedAt"
        FROM survey_responses 
        WHERE survey_id = $1 AND owner_id = $2`,
        [id, ownerId]
      );
    }

    // Parse response_data JSON if it's a string
    survey.existingResponses = responsesResult.rows.map((row: any) => {
      let responseData = row.responseData;
      if (typeof responseData === 'string') {
        try {
          responseData = JSON.parse(responseData);
        } catch (e) {
          console.error('[surveys.routes] Error parsing responseData:', e);
        }
      }
      return {
        ...row,
        responseData
      };
    });

    // Get participant info to check if owner has responded
    const participantInfo = await pool.query(
      'SELECT responded_at, viewed_at FROM survey_participants WHERE survey_id = $1 AND owner_id = $2',
      [id, ownerId]
    );

    if (participantInfo.rows.length > 0) {
      survey.hasResponded = participantInfo.rows[0].responded_at !== null;
      survey.respondedAt = participantInfo.rows[0].responded_at || null;
      survey.viewedAt = participantInfo.rows[0].viewed_at || null;
    } else {
      survey.hasResponded = false;
      survey.respondedAt = null;
      survey.viewedAt = null;
    }

    // Format survey response - convert snake_case to camelCase
    const formattedSurvey = {
      id: survey.id,
      committeeId: survey.committee_id,
      title: survey.title,
      description: survey.description,
      type: survey.type,
      recipientType: survey.recipient_type,
      status: survey.status,
      deadline: survey.deadline,
      allowAnonymous: survey.allow_anonymous,
      createdBy: survey.created_by,
      createdAt: survey.created_at,
      updatedAt: survey.updated_at,
      questions: survey.questions?.map((q: any) => ({
        id: q.id,
        surveyId: q.survey_id,
        questionText: q.question_text,
        questionType: q.question_type,
        isRequired: q.is_required,
        orderIndex: q.order_index,
        createdAt: q.created_at,
        options: q.options
      })),
      hasResponded: survey.hasResponded,
      respondedAt: survey.respondedAt,
      viewedAt: survey.viewedAt,
      existingResponses: survey.existingResponses
    };

    res.json(formattedSurvey);
  } catch (error: any) {
    console.error('Get owner survey error:', error);
    res.status(500).json({ error: error.message || 'Failed to get survey' });
  }
});

// Owner routes - Submit response
router.post('/:id/responses', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Get user's ownerId from database
    // Note: users.id is character varying, not UUID
    const userResult = await pool.query(
      'SELECT owner_id FROM users WHERE id::text = $1',
      [req.user.userId]
    );

    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.status(403).json({ error: 'User is not linked to an owner' });
    }

    const { id } = req.params;
    const ownerId = userResult.rows[0].owner_id;
    const { responses } = req.body; // Array of { questionId, responseData }

    // Validate responses
    if (!responses || !Array.isArray(responses) || responses.length === 0) {
      return res.status(400).json({ error: 'Responses array is required and must not be empty' });
    }

    // Check if survey is published and not closed
    const surveyResult = await pool.query(
      'SELECT * FROM surveys WHERE id = $1',
      [id]
    );

    if (surveyResult.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    const survey = surveyResult.rows[0];

    if (survey.status !== 'published') {
      return res.status(400).json({ error: 'Survey is not published' });
    }

    // Allow responses even if deadline passed - owner should be able to respond to surveys they missed
    // if (survey.deadline && new Date(survey.deadline) < new Date()) {
    //   return res.status(400).json({ error: 'Survey deadline has passed' });
    // }

    // Check if owner is participant
    const participantCheck = await pool.query(
      'SELECT * FROM survey_participants WHERE survey_id = $1 AND owner_id = $2',
      [id, ownerId]
    );

    if (participantCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Not a participant' });
    }

    // Validate each response
    for (const response of responses) {
      if (!response.questionId) {
        return res.status(400).json({ error: 'Each response must have a questionId' });
      }
      if (response.responseData === undefined || response.responseData === null) {
        return res.status(400).json({ error: 'Each response must have responseData' });
      }
    }

    // Delete existing responses
    await pool.query(
      'DELETE FROM survey_responses WHERE survey_id = $1 AND owner_id = $2',
      [id, ownerId]
    );

    // Insert new responses
    for (const response of responses) {
      try {
        await pool.query(
          `INSERT INTO survey_responses (survey_id, question_id, owner_id, response_data)
           VALUES ($1, $2, $3, $4)`,
          [id, response.questionId, survey.allow_anonymous ? null : ownerId, JSON.stringify(response.responseData)]
        );
      } catch (insertError: any) {
        console.error('[surveys.routes] Error inserting response:', insertError);
        console.error('[surveys.routes] Response data:', response);
        throw insertError;
      }
    }

    // Update participant responded_at
    await pool.query(
      'UPDATE survey_participants SET responded_at = CURRENT_TIMESTAMP WHERE survey_id = $1 AND owner_id = $2',
      [id, ownerId]
    );

    res.json({ success: true });
  } catch (error: any) {
    console.error('Submit response error:', error);
    res.status(500).json({ error: error.message || 'Failed to submit response' });
  }
});

// Owner routes - Mark survey as viewed
router.put('/:id/view', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Get user's ownerId from database
    // Note: users.id is character varying, not UUID
    const userResult = await pool.query(
      'SELECT owner_id FROM users WHERE id::text = $1',
      [req.user.userId]
    );

    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.status(403).json({ error: 'User is not linked to an owner' });
    }

    const { id } = req.params;
    const ownerId = userResult.rows[0].owner_id;

    await pool.query(
      'UPDATE survey_participants SET viewed_at = CURRENT_TIMESTAMP WHERE survey_id = $1 AND owner_id = $2',
      [id, ownerId]
    );

    res.json({ success: true });
  } catch (error: any) {
    console.error('Mark viewed error:', error);
    res.status(500).json({ error: error.message || 'Failed to mark as viewed' });
  }
});

// Owner routes - Get survey results (aggregated, no personal info)
router.get('/:id/results', authMiddleware, async (req, res) => {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Get user's ownerId from database
    // Note: users.id is character varying, not UUID
    const userResult = await pool.query(
      'SELECT owner_id FROM users WHERE id::text = $1',
      [req.user.userId]
    );

    if (userResult.rows.length === 0 || !userResult.rows[0].owner_id) {
      return res.status(403).json({ error: 'User is not linked to an owner' });
    }

    const { id } = req.params;
    const ownerId = userResult.rows[0].owner_id;

    // Check if owner is participant
    const participantCheck = await pool.query(
      'SELECT * FROM survey_participants WHERE survey_id = $1 AND owner_id = $2',
      [id, ownerId]
    );

    if (participantCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    // Check if survey is closed or has deadline passed
    const surveyResult = await pool.query(
      'SELECT * FROM surveys WHERE id = $1',
      [id]
    );

    if (surveyResult.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    const survey = surveyResult.rows[0];

    if (survey.status !== 'closed' && (!survey.deadline || new Date(survey.deadline) > new Date())) {
      return res.status(400).json({ error: 'Survey results are not available yet' });
    }

    // Get aggregated results (same as stats but without owner details)
    const questionsResult = await pool.query(
      `SELECT q.*, 
              COALESCE(
                json_agg(
                  json_build_object('id', o.id, 'optionText', o.option_text, 'orderIndex', o.order_index)
                  ORDER BY o.order_index
                ) FILTER (WHERE o.id IS NOT NULL),
                '[]'::json
              ) as options
       FROM survey_questions q
       LEFT JOIN survey_options o ON q.id = o.question_id
       WHERE q.survey_id = $1
       GROUP BY q.id
       ORDER BY q.order_index`,
      [id]
    );

    const questions = questionsResult.rows;

    const stats = await Promise.all(questions.map(async (question: any) => {
      if (question.question_type === 'single_choice' || question.question_type === 'multiple_choice') {
        const optionStats = await pool.query(
          `SELECT 
            o.id as option_id,
            o.option_text,
            COUNT(r.id) as count
           FROM survey_options o
           LEFT JOIN survey_responses r ON r.question_id = $1 
             AND (r.response_data->>'optionId')::uuid = o.id
           WHERE o.question_id = $1
           GROUP BY o.id, o.option_text
           ORDER BY o.order_index`,
          [question.id]
        );

        const totalResponses = await pool.query(
          'SELECT COUNT(DISTINCT owner_id) as count FROM survey_responses WHERE survey_id = $1 AND question_id = $2 AND owner_id IS NOT NULL',
          [id, question.id]
        );

        return {
          ...question,
          optionStats: optionStats.rows,
          totalResponses: parseInt(totalResponses.rows[0].count) || 0
        };
      } else if (question.question_type === 'rating') {
        const ratingStats = await pool.query(
          `SELECT 
            AVG((response_data->>'rating')::numeric) as average,
            MIN((response_data->>'rating')::numeric) as min,
            MAX((response_data->>'rating')::numeric) as max,
            COUNT(*) as count
           FROM survey_responses
           WHERE survey_id = $1 AND question_id = $2`,
          [id, question.id]
        );

        return {
          ...question,
          ratingStats: ratingStats.rows[0]
        };
      } else if (question.question_type === 'yes_no') {
        const yesNoStats = await pool.query(
          `SELECT 
            COUNT(*) FILTER (WHERE response_data->>'answer' = 'yes') as yes_count,
            COUNT(*) FILTER (WHERE response_data->>'answer' = 'no') as no_count,
            COUNT(*) as total
           FROM survey_responses
           WHERE survey_id = $1 AND question_id = $2`,
          [id, question.id]
        );

        return {
          ...question,
          yesNoStats: yesNoStats.rows[0]
        };
      } else {
        // Text questions - don't show individual responses, just count
        const textStats = await pool.query(
          'SELECT COUNT(*) as count FROM survey_responses WHERE survey_id = $1 AND question_id = $2',
          [id, question.id]
        );

        return {
          ...question,
          textStats: { count: parseInt(textStats.rows[0].count) || 0 }
        };
      }
    }));

    const participantsResult = await pool.query(
      `SELECT 
        COUNT(*) as total_participants,
        COUNT(responded_at) as responded_count
       FROM survey_participants
       WHERE survey_id = $1`,
      [id]
    );

    res.json({
      survey: {
        id: survey.id,
        title: survey.title,
        description: survey.description,
        type: survey.type,
        status: survey.status
      },
      questions: stats,
      participants: participantsResult.rows[0]
    });
  } catch (error: any) {
    console.error('Get results error:', error);
    res.status(500).json({ error: error.message || 'Failed to get results' });
  }
});

export default router;

