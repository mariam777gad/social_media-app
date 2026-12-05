import { FollowStatusEnum, LanguageEnum } from "../../common/enum"
import { GeneralValidationFields } from "../../common/utils"
import * as zod from 'zod'


export const followAndUnFollowSchema = (lang: LanguageEnum) => {
    return zod.object({
        params: zod.strictObject({
            followingId: GeneralValidationFields.id(lang),
        }),
    })
}

