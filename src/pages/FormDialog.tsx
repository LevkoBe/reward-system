import {
  Form,
  Modal,
  type FormEntries,
  type ValueByField,
} from "@levkobe/c7one-dev";

interface FormDialogProps<Subject, Items extends FormEntries> {
  subject: Subject | undefined;
  title: string;
  description?: string;
  items: Items;
  submit: string;
  onSubmit: (subject: Subject, values: ValueByField<Items>) => void;
  onClose: () => void;
}

export function FormDialog<Subject, const Items extends FormEntries>({
  subject,
  title,
  description,
  items,
  submit,
  onSubmit,
  onClose,
}: FormDialogProps<Subject, Items>) {
  return (
    <Modal
      open={subject !== undefined}
      onOpenChange={(open) => !open && onClose()}
      title={title}
      description={description}
    >
      <Form
        items={items}
        submit={submit}
        onSubmit={(values) => {
          if (subject !== undefined) onSubmit(subject, values);
          onClose();
        }}
      />
    </Modal>
  );
}
