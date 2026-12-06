// Adapted from shadcn/ui radix registry. See THIRD_PARTY.md.
import { Accordion as AccordionPrimitive, Dialog as DialogPrimitive, Separator as SeparatorPrimitive, Slot, Switch as SwitchPrimitive, Tabs as TabsPrimitive, ToggleGroup as ToggleGroupPrimitive } from 'radix-ui';
import { Plus, X } from 'lucide-react';

export function Button({ asChild = false, className = '', ...props }) {
  const Comp = asChild ? Slot.Root : 'button';
  return <Comp data-slot="button" className={`button ${className}`} {...props} />;
}

export function Separator(props) {
  return <SeparatorPrimitive.Root decorative data-slot="separator" {...props} />;
}

export function ToggleGroup(props) {
  return <ToggleGroupPrimitive.Root data-slot="toggle-group" {...props} />;
}

export function ToggleGroupItem(props) {
  return <ToggleGroupPrimitive.Item data-slot="toggle-group-item" {...props} />;
}

export const Accordion = AccordionPrimitive.Root;
export const AccordionItem = AccordionPrimitive.Item;
export const AccordionContent = AccordionPrimitive.Content;

export function AccordionTrigger({ children, ...props }) {
  return <AccordionPrimitive.Header>
    <AccordionPrimitive.Trigger data-slot="accordion-trigger" {...props}>
      {children}<Plus size={17} aria-hidden="true" />
    </AccordionPrimitive.Trigger>
  </AccordionPrimitive.Header>;
}

export function DetailDialog({ title, description, closeText, children, panelRef, imageRadius, motion = true }) {
  return <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay data-slot="dialog-overlay" data-motion={motion ? undefined : 'off'} />
    <DialogPrimitive.Content data-slot="dialog-content" data-motion={motion ? undefined : 'off'} style={{ '--project-radius': `${imageRadius ?? 8}px` }} aria-describedby={description ? undefined : null} ref={panelRef}>
      <DialogPrimitive.Title data-slot="dialog-title">{title}</DialogPrimitive.Title>
      {description && <DialogPrimitive.Description>{description}</DialogPrimitive.Description>}
      {children}
      <DialogPrimitive.Close asChild>
        <button type="button" className="dialog-close" aria-label={closeText}><X size={23} /></button>
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>;
}

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;

export function Input({ className = '', type, ...props }) {
  return <input data-slot="input" className={className} type={type} {...props} />;
}

export function Switch(props) {
  return <SwitchPrimitive.Root data-slot="switch" {...props}><SwitchPrimitive.Thumb data-slot="switch-thumb" /></SwitchPrimitive.Root>;
}

export function Tabs(props) {
  return <TabsPrimitive.Root data-slot="tabs" {...props} />;
}

export function TabsList(props) {
  return <TabsPrimitive.List data-slot="tabs-list" {...props} />;
}

export function TabsTrigger(props) {
  return <TabsPrimitive.Trigger data-slot="tabs-trigger" {...props} />;
}

export function TabsContent(props) {
  return <TabsPrimitive.Content data-slot="tabs-content" {...props} />;
}
