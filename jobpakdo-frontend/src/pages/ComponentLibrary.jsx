import React, { useState } from "react";
import { Search, Mail, Star } from "lucide-react";
import Button from "../components/ui/Button";
import { Input, Select, Checkbox, Radio, Label } from "../components/ui/Form";
import {
  Badge, Chip, StatCard, Tabs, Accordion, Tooltip, EmptyState, Skeleton, Toast, Pagination, Modal,
} from "../components/ui/Misc";
import JobCard from "../components/cards/JobCard";
import CompanyCard from "../components/cards/CompanyCard";
import { sampleJob, sampleCompany, sampleFaqs } from "../data/static";

const jobs = [sampleJob, { ...sampleJob, id: -1, title: "Product Designer", featured: false }];
const companies = [sampleCompany, { ...sampleCompany, id: -1, name: "Frame Studio", verified: false }];
const faqs = sampleFaqs;

export default function ComponentLibrary() {
  const [tab, setTab] = useState("Design");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [radioVal, setRadioVal] = useState("a");

  return (
    <div className="container-app py-12">
      <h1 className="text-h2m font-semibold text-textp md:text-h2">Component Library</h1>
      <p className="mt-2 max-w-lg text-[15px] text-texts">Reusable, accessible building blocks used across JobPakdo.</p>

      <Block title="Buttons">
        <div className="flex flex-wrap gap-3">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="accent">Accent</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="primary" icon={Search}>With Icon</Button>
          <Button variant="primary" disabled>Disabled</Button>
        </div>
      </Block>

      <Block title="Inputs & Selects">
        <div className="grid max-w-xl gap-4">
          <div><Label>Text input</Label><Input placeholder="Placeholder text" /></div>
          <div><Label>With icon</Label><Input icon={Mail} placeholder="you@example.com" /></div>
          <div><Label>Password</Label><Input type="password" placeholder="Enter password" /></div>
          <div><Label>With error</Label><Input placeholder="Invalid value" error="This field is required" /></div>
          <div><Label>Select</Label><Select><option>Option A</option><option>Option B</option></Select></div>
        </div>
      </Block>

      <Block title="Checkboxes & Radio">
        <div className="flex flex-wrap gap-6">
          <Checkbox label="Remote only" checked onChange={() => {}} />
          <Checkbox label="Unchecked" checked={false} onChange={() => {}} />
          <Radio label="Option A" checked={radioVal === "a"} onChange={() => setRadioVal("a")} />
          <Radio label="Option B" checked={radioVal === "b"} onChange={() => setRadioVal("b")} />
        </div>
      </Block>

      <Block title="Badges & Chips">
        <div className="flex flex-wrap gap-2">
          <Badge tone="primary">Primary</Badge>
          <Badge tone="success">Verified</Badge>
          <Badge tone="warning">Pending</Badge>
          <Badge tone="danger">Rejected</Badge>
          <Badge tone="accent">Featured</Badge>
          <Badge tone="neutral">Neutral</Badge>
          <Chip active>Remote</Chip>
          <Chip>Internship</Chip>
          <Chip onRemove={() => {}}>Removable</Chip>
        </div>
      </Block>

      <Block title="Tabs">
        <Tabs tabs={["Design", "Development", "Content"]} active={tab} onChange={setTab} />
      </Block>

      <Block title="Accordion">
        <div className="max-w-xl"><Accordion items={faqs.slice(0, 3)} /></div>
      </Block>

      <Block title="Stat Cards">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <StatCard label="Active Jobs" value="1,247" delta="+64 today" icon={Star} />
          <StatCard label="Applications" value="342" delta="-3% this week" deltaTone="danger" icon={Star} />
        </div>
      </Block>

      <Block title="Tooltip">
        <Tooltip label="This is a tooltip"><Button variant="secondary">Hover me</Button></Tooltip>
      </Block>

      <Block title="Toast">
        <div className="max-w-sm space-y-3">
          <Toast tone="success" message="Application submitted successfully" onClose={() => {}} />
          <Toast tone="error" message="Something went wrong" onClose={() => {}} />
          <Toast tone="info" message="Your profile is 80% complete" onClose={() => {}} />
        </div>
      </Block>

      <Block title="Modal">
        <Button onClick={() => setModalOpen(true)}>Open Modal</Button>
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Confirm Action"
          footer={<><Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button><Button size="sm" onClick={() => setModalOpen(false)}>Confirm</Button></>}
        >
          <p className="text-sm text-texts">Are you sure you want to proceed with this action?</p>
        </Modal>
      </Block>

      <Block title="Pagination">
        <Pagination page={page} total={5} onChange={setPage} />
      </Block>

      <Block title="Empty State">
        <EmptyState icon={Search} title="No jobs found" description="Try adjusting your filters or search terms." action={<Button size="sm">Clear Filters</Button>} />
      </Block>

      <Block title="Loading Skeletons">
        <div className="grid max-w-md gap-3">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-24 w-full" />
        </div>
      </Block>

      <Block title="Job Card">
        <div className="max-w-sm"><JobCard job={jobs[0]} /></div>
      </Block>

      <Block title="Company Card">
        <div className="max-w-[220px]"><CompanyCard company={companies[0]} /></div>
      </Block>
    </div>
  );
}

function Block({ title, children }) {
  return (
    <div className="mt-10 border-t border-borderc pt-8 first:mt-8 first:border-0 first:pt-0">
      <h2 className="mb-5 text-lg font-semibold text-textp">{title}</h2>
      {children}
    </div>
  );
}
