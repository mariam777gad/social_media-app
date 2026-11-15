import { EventEmitter } from 'node:events'
import { sendEmail } from './send.email'
import { verifyEmailTemplate } from './email.templetes'
import { EmailSubjectEnum } from '../../enum'

export const emailEvent = new EventEmitter()

emailEvent.on('sendEmail', async ({
   recipients,
   subject = EmailSubjectEnum.CONFIRM_EMAIL,
   data }: {
      recipients: { to?: string[], cc?: string[], bcc?: string[] },
      subject?: EmailSubjectEnum,
      data: any
   }) => {
   try {
      await sendEmail({
         ...recipients,
         subject,
         html: verifyEmailTemplate({ code: data.code, subject, title: data.title ?? subject })
      })
   } catch (err) {
      console.error("EMAIL EVENT ERROR:", err);
   }
})