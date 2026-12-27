import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import type { ResumeData } from '../types';

export async function exportResumeToDocx(resume: ResumeData): Promise<void> {
  const sections: Paragraph[] = [];

  sections.push(
    new Paragraph({
      text: resume.fullName || 'Your Name',
      heading: HeadingLevel.TITLE,
      spacing: { after: 80 },
    })
  );

  if (resume.headline?.trim()) {
    sections.push(
      new Paragraph({
        children: [new TextRun({ text: resume.headline.trim(), size: 22, color: '1D4ED8', bold: true })],
        spacing: { after: 60 },
      })
    );
  }

  const contactParts = [resume.email, resume.phone, resume.location, resume.linkedin, resume.github, resume.portfolio].filter(Boolean);
  if (contactParts.length) {
    sections.push(
      new Paragraph({
        children: [new TextRun({ text: contactParts.join(' · '), size: 20, color: '475569' })],
        spacing: { after: 180 },
      })
    );
  }

  const addHeading = (title: string) =>
    sections.push(
      new Paragraph({
        text: title,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 180, after: 80 },
      })
    );

  if (resume.summary.trim()) {
    addHeading('Professional Summary');
    sections.push(new Paragraph({ text: resume.summary, spacing: { after: 100 } }));
  }

  if (resume.objective.trim()) {
    addHeading('Career Objective');
    sections.push(new Paragraph({ text: resume.objective, spacing: { after: 100 } }));
  }

  if (resume.skills.trim()) {
    addHeading('Technical Skills');
    sections.push(new Paragraph({ text: resume.skills, spacing: { after: 100 } }));
  }

  if (resume.softSkills?.trim()) {
    addHeading('Core Competencies & Soft Skills');
    sections.push(new Paragraph({ text: resume.softSkills, spacing: { after: 100 } }));
  }

  if (resume.experience.some((e) => e.company || e.role)) {
    addHeading('Experience & Internships');
    for (const exp of resume.experience) {
      if (!exp.company && !exp.role) continue;
      sections.push(
        new Paragraph({
          children: [
            new TextRun({ text: `${exp.role} — ${exp.company}`, bold: true }),
            exp.period ? new TextRun({ text: `  (${exp.period})`, color: '64748B' }) : new TextRun(''),
          ],
          spacing: { before: 60, after: 40 },
        })
      );
      for (const line of exp.highlights.split('\n').map((l) => l.trim()).filter(Boolean)) {
        sections.push(new Paragraph({ text: line.replace(/^[-•]\s*/, ''), bullet: { level: 0 } }));
      }
    }
  }

  if (resume.projects.some((p) => p.name)) {
    addHeading('Projects');
    for (const proj of resume.projects) {
      if (!proj.name) continue;
      sections.push(
        new Paragraph({
          children: [
            new TextRun({ text: proj.name, bold: true }),
            proj.tech ? new TextRun({ text: ` · ${proj.tech}`, color: '475569' }) : new TextRun(''),
          ],
          spacing: { before: 60, after: 30 },
        })
      );
      if (proj.description.trim()) {
        sections.push(new Paragraph({ text: proj.description, spacing: { after: 50 } }));
      }
      if (proj.link.trim()) {
        sections.push(new Paragraph({ children: [new TextRun({ text: proj.link, size: 18, color: '2563EB' })] }));
      }
    }
  }

  if (resume.education.some((e) => e.institution || e.degree)) {
    addHeading('Education');
    for (const edu of resume.education) {
      if (!edu.institution && !edu.degree) continue;
      sections.push(
        new Paragraph({
          children: [
            new TextRun({ text: edu.degree || 'Degree', bold: true }),
            new TextRun({ text: edu.institution ? ` — ${edu.institution}` : '' }),
            new TextRun({
              text: [edu.year, edu.score].filter(Boolean).length
                ? `  (${[edu.year, edu.score].filter(Boolean).join(' · ')})`
                : '',
              color: '64748B',
            }),
          ],
          spacing: { after: 50 },
        })
      );
    }
  }

  if (resume.certifications.trim()) {
    addHeading('Certifications');
    sections.push(new Paragraph({ text: resume.certifications }));
  }

  if (resume.achievements.trim()) {
    addHeading('Achievements');
    sections.push(new Paragraph({ text: resume.achievements }));
  }

  if (resume.languagesSpoken?.trim()) {
    addHeading('Languages');
    sections.push(new Paragraph({ text: resume.languagesSpoken }));
  }

  if (resume.interests?.trim()) {
    addHeading('Interests');
    sections.push(new Paragraph({ text: resume.interests }));
  }

  if (resume.additionalInfo.trim()) {
    addHeading('Additional Information');
    sections.push(new Paragraph({ text: resume.additionalInfo }));
  }

  const doc = new Document({
    sections: [{ properties: {}, children: sections }],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(resume.title || resume.fullName || 'devpath-resume').replace(/[^a-z0-9-_]/gi, '_')}.docx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
