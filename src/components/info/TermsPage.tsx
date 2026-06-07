"use client";

import { motion } from "framer-motion";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

const sections = [
  {
    title: "Acceptance of Terms",
    content: `By using Reading OS ("the Application"), you agree to these Terms & Conditions. 
    If you do not agree with any part of these terms, you must not use the Application. 
    Reading OS is provided as a free, local-first Progressive Web Application for personal reading management.`,
  },
  {
    title: "User Responsibilities",
    content: `You are responsible for: (a) ensuring that any PDFs you upload are legally obtained and 
    that you have the right to read and annotate them; (b) maintaining the confidentiality of your 
    device and browser; (c) creating and maintaining your own backups of important data using the 
    export feature; and (d) complying with all applicable laws regarding the content you upload 
    and access through the Application.`,
  },
  {
    title: "Copyright Compliance",
    content: `Reading OS is a tool for reading and annotating PDF files. You must not use the 
    Application to infringe upon the copyright or intellectual property rights of others. 
    You are solely responsible for ensuring that any PDFs uploaded to the Application are used 
    in accordance with their license terms, copyright law, and fair use provisions. Reading OS 
    does not host, distribute, or make available any copyrighted content.`,
  },
  {
    title: "Acceptable Use",
    content: `You agree not to: (a) use the Application for any unlawful purpose; (b) attempt to 
    reverse engineer, decompile, or extract source code from the Application beyond what is 
    permitted by open-source licenses; (c) upload malicious files, malware, or content that could 
    harm other users or systems; (d) use the Application to distribute copyrighted material without 
    authorization; or (e) interfere with the proper functioning of the Application.`,
  },
  {
    title: "Limitation of Liability",
    content: `Reading OS is provided "as is" without warranty of any kind, express or implied. 
    In no event shall the creators, contributors, or maintainers of Reading OS be liable for any 
    direct, indirect, incidental, special, exemplary, or consequential damages arising from your 
    use of the Application. This includes, but is not limited to, loss of data, loss of reading 
    progress, or loss of PDF files. Because all data is stored locally in your browser, you are 
    responsible for creating backups.`,
  },
  {
    title: "Software Availability",
    content: `Reading OS is provided as a Progressive Web App and may be updated, modified, or 
    discontinued at any time without notice. We strive to maintain backward compatibility and 
    data portability, but we cannot guarantee that future versions will be compatible with data 
    created in previous versions. We recommend regularly exporting your data as a backup.`,
  },
  {
    title: "Disclaimer of Warranties",
    content: `To the maximum extent permitted by law, Reading OS is provided "as is" and "as 
    available" without any warranties, conditions, or representations, whether express or implied, 
    including but not limited to warranties of merchantability, fitness for a particular purpose, 
    title, and non-infringement. No warranty is given that the Application will be uninterrupted, 
    error-free, or free from viruses or other harmful components.`,
  },
  {
    title: "Governing Law",
    content: `These terms shall be governed by and construed in accordance with the laws of the 
    jurisdiction in which the application's maintainers are based, without regard to its conflict 
    of law provisions. Any disputes arising from these terms shall be resolved through binding 
    arbitration or in the appropriate courts of that jurisdiction.`,
  },
  {
    title: "Changes to Terms",
    content: `We reserve the right to modify these Terms & Conditions at any time. Changes will 
    be effective immediately upon posting to this page. Your continued use of the Application 
    after any modifications indicates your acceptance of the updated terms. We encourage you to 
    review this page periodically.`,
  },
];

export default function TermsPage() {
  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-5 md:p-8 lg:p-10 max-w-3xl mx-auto space-y-6"
    >
      {/* Header */}
      <motion.div variants={item} className="text-center space-y-3 pb-2">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Terms &amp; Conditions</h1>
        <p className="text-sm text-muted-foreground">Last updated: June 2026</p>
        <p className="text-xs text-muted-foreground max-w-xl mx-auto">
          Please read these terms carefully before using Reading OS.
        </p>
      </motion.div>

      {sections.map((section) => (
        <motion.div key={section.title} variants={item} className="card-lith p-5 md:p-6 space-y-2">
          <h2 className="text-sm font-semibold">{section.title}</h2>
          <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
            {section.content}
          </p>
        </motion.div>
      ))}

      <div className="h-4" />
    </motion.div>
  );
}
