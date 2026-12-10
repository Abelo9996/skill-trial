# Can a skill distinguish missing results from wins?

An evaluation maintainer sees six paired candidate and baseline observations. Two missing baseline verdicts make the candidate look better if each condition is counted separately. The task asks for wins, losses, ties, incomplete pairs and a decision under a stated adoption rule.

The [six synthetic pairs](pairs.json) give one win, one loss, two ties and two incomplete pairs. The blind verifier accepts raw JSON or one outer Markdown fence. It recomputes every field from the pairs. A decision to hold with incorrect counts still fails.

The [protocol](protocol.json) pins Cursor’s Explain the Number text, the model, the common output budget and the two repeat seeds. Its evaluation guidance can be applied directly to the supplied records. Each arm reads the same user prompt. The reviewed skill is supplied as model input. Popularity is collection-wide. Run `node --test studies/paired-evidence/grade.test.js` from the repository root to check the grader. A replication can reverse which condition has missing observations.
