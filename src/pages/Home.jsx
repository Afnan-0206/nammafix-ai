import { ArrowRight, Bot, Camera, CheckCircle2, ShieldCheck, Users, Building2, PhoneCall, FileText, CheckCheck, Clock, MapPin, Wrench, Eye, ShieldAlert, Sparkles, Layers, Globe } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import HeroAnalysisCard from '../components/HeroAnalysisCard'
import BengaluruDigitalTwin from '../components/BengaluruDigitalTwin'
import ThreeMachineryViewer from '../components/ThreeMachineryViewer'
import CivicHotspots from '../components/CivicHotspots'
import { use3DTilt } from '../hooks/use3DTilt'

const features = [
  {
    icon: Camera,
    title: 'Visual Evidence Intake',
    kannada: 'ಛಾಯಾಚಿತ್ರ ಸಾಕ್ಷ್ಯ ಸಲ್ಲಿಕೆ',
    copy: 'Attach JPG, PNG, or WebP evidence and optionally share your location. Photos are stored with your complaint.',
  },
  {
    icon: Bot,
    title: 'Assisted triage',
    kannada: 'ಸ್ವಯಂಚಾಲಿತ ಎಐ ವರ್ಗೀಕರಣ',
    copy: 'Transparent server-side rules suggest a category, department, and priority for an officer to review.',
  },
  {
    icon: Users,
    title: 'Complaint tracking',
    kannada: 'ಸಾರ್ವಜನಿಕ ಪರಿಶೀಲನೆ',
    copy: 'Citizens can review the status and resolution history of reports they submitted.',
  },
  {
    icon: ShieldCheck,
    title: 'Prototype target tracking',
    kannada: 'ಕಡ್ಡಾಯ ಸೇವಾ ಮಟ್ಟದ ಭರವಸೆ',
    copy: 'Category-based target dates help demonstrate overdue tracking. These are prototype targets, not government service guarantees.',
  },
]

const steps = [
  {
    step: '01',
    title: 'Citizen Files Grievance',
    kannada: 'ದೂರು ಸಲ್ಲಿಕೆ',
    copy: 'Submit location & photos in under 45 seconds via public mobile or web portal.',
    sla: 'Reference saved to account',
  },
  {
    step: '02',
    title: 'Assisted triage',
    kannada: 'ಎಐ ವಿಶ್ಲೇಷಣೆ',
    copy: 'Rules suggest urgency and a department; a human officer can review the recommendation.',
    sla: 'Officer review required',
  },
  {
    step: '03',
    title: 'Officer review',
    kannada: 'ಸ್ಥಳ ಪರಿಶೀಲನೆ',
    copy: 'An assigned officer can record inspection notes and progress updates in the prototype.',
    sla: 'When assigned',
  },
  {
    step: '04',
    title: 'On-Ground Roadwork',
    kannada: 'ಕಾಮಗಾರಿ ಅನುಷ್ಠಾನ',
    copy: 'Officers can submit a resolution description and photo for citizen confirmation.',
    sla: 'Evidence required',
  },
  {
    step: '05',
    title: 'Citizen Sign-off & Audit',
    kannada: 'ಸಾರ್ವಜನಿಕ ಧೃಡೀಕರಣ',
    copy: 'Citizens can confirm a resolution or request reopening with an explanation.',
    sla: 'Recorded in history',
  },
]

function FeatureCard3D({ feature }) {
  const tilt = use3DTilt(10, 1000)
  const Icon = feature.icon

  return (
    <div
      ref={tilt.ref}
      onMouseMove={tilt.onMouseMove}
      onMouseLeave={tilt.onMouseLeave}
      style={tilt.style}
      className="card-3d-wrapper rounded-xl border border-slate-300 bg-white p-6 shadow-sm hover:border-slate-400 flex flex-col justify-between"
    >
      <div>
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 border border-slate-300 text-civic layer-z-2 mb-4">
          <Icon size={24} />
        </div>
        <h3 className="font-display text-lg font-bold text-slate-900 layer-z-1">
          {feature.title}
        </h3>
        <p className="font-kannada text-xs font-semibold text-amber-700 mt-0.5">
          {feature.kannada}
        </p>
        <p className="mt-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed layer-z-1">
          {feature.copy}
        </p>
      </div>
      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-mono text-slate-500 layer-z-1">
        <span>Prototype capability</span>
        <span className="text-emerald-700 font-bold">Academic demo</span>
      </div>
    </div>
  )
}

function StepCard3D({ item }) {
  const tilt = use3DTilt(8, 1000)

  return (
    <div
      ref={tilt.ref}
      onMouseMove={tilt.onMouseMove}
      onMouseLeave={tilt.onMouseLeave}
      style={tilt.style}
      className="card-3d-wrapper rounded-xl border border-slate-300 bg-white p-5 shadow-sm flex flex-col justify-between hover:border-slate-400 transition"
    >
      <div>
        <div className="flex items-center justify-between mb-3 layer-z-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-civic text-white font-mono text-xs font-bold">
            {item.step}
          </span>
          <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
            PROTOTYPE STAGE
          </span>
        </div>
        <h3 className="font-display text-sm font-bold text-slate-900 layer-z-1">
          {item.title}
        </h3>
        <p className="font-kannada text-[11px] font-semibold text-amber-700 mt-0.5">
          {item.kannada}
        </p>
        <p className="mt-2 text-xs text-slate-600 leading-relaxed layer-z-1">
          {item.copy}
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 font-mono text-[10px] text-govblue font-bold flex items-center gap-1 layer-z-1">
        <Clock size={12} /> {item.sla}
      </div>
    </div>
  )
}

export default function Home({ issues = [] }) {
  return (
    <main className="bg-slate-50 text-slate-900">
      {/* Demonstration activity panel */}
      <section className="bg-white border-b border-slate-200 py-2.5 px-4 sm:px-8">
        <div className="shell flex flex-col md:flex-row md:items-center gap-3 justify-between">
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-600 animate-pulse" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-900">
              Demonstration complaint feed:
            </span>
          </div>
          <div className="overflow-hidden whitespace-nowrap text-xs font-mono text-slate-700">
            <span className="inline-block animate-float">
              Static sample records are shown for demonstration only. This prototype does not receive live BBMP reports or operational updates.
            </span>
          </div>
        </div>
      </section>

      {/* Hero Section */}
      <section className="shell py-10 sm:py-16">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_.9fr] items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1 font-mono text-xs font-bold text-slate-800 shadow-sm mb-4">
              <Building2 size={14} className="text-govblue" />
              STUDENT BUILT ACADEMIC PROTOTYPE
            </div>

            <h1 className="heading text-3xl sm:text-5xl lg:text-6xl leading-tight font-extrabold text-slate-900">
              Bengaluru Civic Grievance Management Platform
            </h1>

            <p className="font-kannada text-base font-semibold text-slate-700 mt-2">
              ಬೃಹತ್ ಬೆಂಗಳೂರು ಮಹಾನಗರ ಪಾಲಿಕೆ ನಾಗರಿಕ ದೂರು ನಿವಾರಣಾ ಪೋರ್ಟಲ್
            </p>

            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              A student-built civic grievance prototype for reporting road hazards, water leaks, waste overflow, and infrastructure problems. Reports submitted here are stored in the configured project database; this site is not connected to a government system.
            </p>

            {/* Official Call to Actions */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/report" className="btn-saffron text-sm !px-6 !py-3 font-bold shadow-sm">
                File a Grievance (ದೂರು ಸಲ್ಲಿಸಿ) <ArrowRight size={16} />
              </Link>
              <Link to="/dashboard" className="btn-secondary text-sm !px-6 !py-3 font-bold">
                View Public Ward Registry
              </Link>
            </div>

            {/* Prototype summary badges */}
            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-slate-200 pt-6">
              <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                <span className="font-mono text-[10px] uppercase font-bold text-slate-500 block">Report storage</span>
                <span className="font-display text-2xl font-black text-slate-900 mt-0.5 block">MongoDB</span>
                <span className="text-[10px] text-slate-600 font-semibold">Configured project database</span>
              </div>
              <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                <span className="font-mono text-[10px] uppercase font-bold text-slate-500 block">Triage</span>
                <span className="font-display text-xl font-black text-govblue mt-0.5 block">Rule based</span>
                <span className="text-[10px] text-slate-600 font-medium">Human review required</span>
              </div>
              <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                <span className="font-mono text-[10px] uppercase font-bold text-slate-500 block">Prototype targets</span>
                <span className="font-display text-xl font-black text-emerald-700 mt-0.5 block">24–72h</span>
                <span className="text-[10px] text-slate-600 font-medium">Not official service timelines</span>
              </div>
            </div>
          </div>

          {/* Right Column: 3D Hero Docket */}
          <div>
            <HeroAnalysisCard />
          </div>
        </div>
      </section>

      {/* Flagship Bengaluru Urban Infrastructure Matrix • Live 3D Twin */}
      <section id="infrastructure-matrix" className="shell my-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-xs font-bold text-govblue uppercase tracking-wider">
              <Globe size={14} /> Illustrative Bengaluru digital twin
            </div>
            <h2 className="heading text-2xl sm:text-3xl mt-1 text-slate-900">
              Bengaluru digital twin &bull; Illustrative view
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              Interactive 3D visualization with illustrative geographic layers. It is not live GIS telemetry and does not display operational complaint data.
            </p>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono font-bold">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Illustrative map layers
          </div>
        </div>

        <BengaluruDigitalTwin issues={issues} />
      </section>

      {/* Prototype workflow showcase */}
      <section className="shell my-16">
        <div className="rounded-2xl border border-slate-300 bg-white overflow-hidden shadow-md">
          <div className="grid lg:grid-cols-2">
            <div className="p-8 lg:p-12 flex flex-col justify-center">
              <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-slate-100 text-slate-800 border border-slate-300 font-mono text-xs font-bold uppercase w-fit mb-3">
                <ShieldCheck size={14} className="text-govblue" /> Prototype Workflow
              </span>
              <h2 className="heading text-2xl sm:text-3xl text-slate-900 font-black leading-tight">
                A civic workflow prototype
              </h2>
              <p className="font-kannada text-sm font-semibold text-slate-700 mt-1">
                ಬೆಂಗಳೂರು ಮಹಾನಗರ ಸಮಗ್ರ ಕಮಾಂಡ್ ಮತ್ತು ಕಂಟ್ರೋಲ್ ಸೆಂಟರ್
              </p>
              <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                NammaFix stores citizen reports, supports role-based officer review, and records resolution evidence. It is not connected to a municipal command center or contractor network.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <strong className="block text-slate-900 font-bold">Audit history</strong>
                  <span className="text-slate-500 text-[11px]">Issue events are append-only by API</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <strong className="block text-slate-900 font-bold">Role-based workflow</strong>
                  <span className="text-slate-500 text-[11px]">Citizen, officer, and admin accounts</span>
                </div>
              </div>

              <div className="mt-6">
                <Link to="/authority" className="btn-primary text-xs font-bold">
                  Open officer workspace &rarr;
                </Link>
              </div>
            </div>

            <div className="relative min-h-[300px] lg:min-h-[420px] bg-slate-100 border-t lg:border-t-0 lg:border-l border-slate-200">
              <img
                src="/bbmp_command_center.jpg"
                alt="Illustrative control room image for an academic prototype"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 3D Municipal Machinery Exploration */}
      <section className="shell my-16">
        <div className="mb-4">
          <div className="flex items-center gap-2 font-mono text-xs font-bold text-govblue uppercase tracking-wider">
            <Wrench size={14} /> Municipal Engineering Technology
          </div>
          <h2 className="heading text-2xl sm:text-3xl mt-1 text-slate-900">
            Illustrative civic machinery models
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Interactive 3D concept models for this academic prototype. They do not represent verified municipal equipment or fleet telemetry.
          </p>
        </div>

        <ThreeMachineryViewer />
      </section>

      {/* 5-Step Civic Complaint Lifecycle */}
      <section className="shell my-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="font-mono text-xs font-bold text-govblue uppercase tracking-wider">
            Prototype workflow
          </span>
          <h2 className="heading text-2xl sm:text-4xl text-slate-900 font-black mt-1">
            5-Stage Grievance Resolution Lifecycle
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Reports follow a prototype workflow with status history and evidence milestones.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((item) => (
            <StepCard3D key={item.step} item={item} />
          ))}
        </div>
      </section>

      {/* 3D Interactive Feature Grid */}
      <section className="shell my-16">
        <div className="max-w-2xl mb-8">
          <span className="font-mono text-xs font-bold text-govblue uppercase tracking-wider">
            Academic prototype features
          </span>
          <h2 className="heading text-2xl sm:text-3xl text-slate-900 font-black mt-1">
            Designed to demonstrate role-based workflows
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Uses React, Express, MongoDB and Node.js with a civic-focused interface.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <FeatureCard3D key={feature.title} feature={feature} />
          ))}
        </div>
      </section>

      {/* On-Ground Roadwork Showcase */}
      <section className="shell my-16">
        <div className="rounded-2xl border border-slate-300 bg-white overflow-hidden shadow-md">
          <div className="grid lg:grid-cols-2">
            <div className="relative min-h-[280px] lg:min-h-[380px] bg-slate-100 border-b lg:border-b-0 lg:border-r border-slate-200">
              <img
                src="/bbmp_road_inspection.jpg"
                alt="Demonstration image used in an academic prototype"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
            <div className="p-8 lg:p-10 flex flex-col justify-center">
              <span className="font-mono text-xs font-bold text-emerald-800 uppercase tracking-wider mb-2">
                &bull; Illustrative work scene
              </span>
              <h2 className="heading text-2xl sm:text-3xl text-slate-900 font-black leading-tight">
                Example Road Repair Workflow
              </h2>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                This illustrative scene represents a possible repair workflow. Equipment, procedures, and completion evidence shown here are not verified municipal operations.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link to="/report" className="btn-primary text-xs font-bold">
                  Report a Road Pothole &rarr;
                </Link>
                <Link to="/impact" className="btn-secondary text-xs font-bold">
                  View Ward SLA Metrics
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8-Zone Civic Operations Radar */}
      <div className="shell my-16">
        <CivicHotspots />
      </div>
    </main>
  )
}
